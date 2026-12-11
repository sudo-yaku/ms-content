import { ContentResortAreaCodeEnum } from "@udx-node/ms-content-connector";
import { ContentTridionAdapter } from "../adapters/tridion/content.tridion.adapter";
import { TridionMobileCollectionConfigRedisModel } from "../models/adapters/redis";
import { ContentGraphQlLogicModel } from "../models/logic/content-graph-ql.logic.model";
import { TridionFlattenedFieldsLogicModel } from "../models/logic/tridion-flattened-fields.logic.model";
import { TcmIdUtility } from "./tcm-id.utility";
import { TridionRawContentUtility } from "./tridion-raw-content.utility";

export class MobileCollectionUtility {
    /**
     * Replaces mobile set/layout collection component references with flattened component data.
     *
     * @param content the flattened collection item to hydrate
     * @param mobileCollectionConfig content configuration with Tridion template IDs
     * @param publicationId the Tridion GraphQL publication identifier
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param resortAreaCode the resort area code
     * @param publicationType the type of publication for the rquest
     * @param extendCl whether linked components are expanded instead of returned as tcm ids
     * @returns the hydrated mobile collections
     */
    public static async processMobileSetLayoutCollectionResultSet(
        content: ContentGraphQlLogicModel,
        mobileCollectionConfig: TridionMobileCollectionConfigRedisModel,
        publicationId: number,
        namespaceId: number,
        resortAreaCode: ContentResortAreaCodeEnum,
        publicationType: string,
        extendCl = true
    ): Promise<ContentGraphQlLogicModel> {

        const contentData = this.recordOrEmpty(content.data);
        const collectionItems = this.recordArray(contentData.items);

        if (!collectionItems.length) {
            return content;
        }

        const collectionTcmIds = collectionItems.flatMap((item) =>
            this.recordArray(item.component)
                .map((component) => this.stringOrUndefined(component.tcmId))
                .filter((tcmId): tcmId is string => Boolean(tcmId))
        );

        const collectionLookup = await this.buildFlattenedLookup(
            collectionTcmIds,
            mobileCollectionConfig.mobileCollectionTemplateId,
            publicationId,
            namespaceId,
            resortAreaCode,
            publicationType,
            extendCl
        );

        for (const item of collectionItems) {
            item.component = this.recordArray(item.component)
                .map((component) => {
                    const tcmId = this.stringOrUndefined(component.tcmId);

                    if (!tcmId) {
                        return undefined;
                    }

                    return this.recordOrUndefined(collectionLookup[tcmId]?.data);
                })
                .filter((component) => this.isRecordWithTcmId(component));
        }

        // Each resolved component is a flattened MobileCollection item whose own `items`
        //   field holds child tcm refs in the same flat shape used by processMobileCollectionResultSet.
        const components = collectionItems.flatMap((collectionItem) => this.recordArray(collectionItem.component));

        await this.resolveTcmReferences(
            components,
            "items",
            mobileCollectionConfig.mobileChildComponentTemplateId,
            publicationId,
            namespaceId,
            resortAreaCode,
            publicationType,
            extendCl
        );

        return content;
    }

    /**
     * Replaces mobile collection item references with flattened component data.
     *
     * @param content the flattened collection item to hydrate
     * @param mobileCollectionConfig content configuration with Tridion template IDs
     * @param publicationId the Tridion GraphQL publication identifier
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param resortAreaCode the resort area code
     * @param publicationType the type of publication for the request
     * @param extendCl whether linked components are expanded instead of returned as tcm ids
     * @returns the hydrated mobile collection
     */
    public static async processMobileCollectionResultSet(
        content: ContentGraphQlLogicModel,
        mobileCollectionConfig: TridionMobileCollectionConfigRedisModel,
        publicationId: number,
        namespaceId: number,
        resortAreaCode: ContentResortAreaCodeEnum,
        publicationType: string,
        extendCl = true
    ): Promise<ContentGraphQlLogicModel> {

        const contentData = this.recordOrEmpty(content.data);
        const collectionItems = this.recordArray(contentData.items);

        if (!collectionItems.length) {
            return content;
        }

        // MobileCollection items hold the child tcm id directly (no nested .component wrapper).
        await this.resolveTcmReferences(
            [contentData],
            "items",
            mobileCollectionConfig.mobileChildComponentTemplateId,
            publicationId,
            namespaceId,
            resortAreaCode,
            publicationType,
            extendCl
        );

        return content;
    }

    /**
     * Resolves tcm id references held in a parent's field and replaces them in place with their
     * flattened dynamic component presentation data.
     *
     * @param parents the records whose field holds flat tcm id references
     * @param fieldName the field on each parent holding the tcm id reference array
     * @param templateId the dynamic component presentation template ID
     * @param publicationId the Tridion GraphQL publication identifier
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param resortAreaCode the resort area code
     * @param publicationType the type of publication for the request
     * @param extendCl whether linked components are expanded instead of returned as tcm ids
     */
    private static async resolveTcmReferences(
        parents: TridionFlattenedFieldsLogicModel[],
        fieldName: string,
        templateId: number,
        publicationId: number,
        namespaceId: number,
        resortAreaCode: ContentResortAreaCodeEnum,
        publicationType: string,
        extendCl: boolean
    ): Promise<void> {
        const tcmIds = parents.flatMap((parent) =>
            this.recordArray(parent[fieldName])
                .map((entry) => this.stringOrUndefined(entry.tcmId))
                .filter((tcmId): tcmId is string => Boolean(tcmId))
        );

        const lookup = await this.buildFlattenedLookup(
            tcmIds,
            templateId,
            publicationId,
            namespaceId,
            resortAreaCode,
            publicationType,
            extendCl
        );

        for (const parent of parents) {
            parent[fieldName] = this.recordArray(parent[fieldName])
                .map((entry) => {
                    const tcmId = this.stringOrUndefined(entry.tcmId);
                    return tcmId ? this.recordOrUndefined(lookup[tcmId]?.data) : undefined;
                })
                .filter((entry) => this.isRecordWithTcmId(entry));
        }
    }

    /**
     * Builds a lookup of flattened dynamic component presentations keyed by their original TCM IDs.
     *
     * @param tcmIds the component TCM IDs to load
     * @param templateId the dynamic component presentation template ID
     * @param publicationId the Tridion GraphQL publication identifier
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param resortAreaCode the resort area code
     * @param publicationType the type of publication for the request
     * @param extendCl whether linked components are expanded instead of returned as tcm ids
     * @returns flattened component content keyed by TCM ID
     */
    private static async buildFlattenedLookup(
        tcmIds: string[],
        templateId: number,
        publicationId: number,
        namespaceId: number,
        resortAreaCode: ContentResortAreaCodeEnum,
        publicationType: string,
        extendCl: boolean
    ): Promise<Record<string, ContentGraphQlLogicModel>> {

        const itemIdToTcmId: Record<number, string> = {};

        for (const tcmId of [...new Set(tcmIds)]) {
            const itemId = TcmIdUtility.parseItemId(tcmId);

            if (itemId) {
                itemIdToTcmId[itemId] = tcmId;
            }
        }

        const componentIds = Object.keys(itemIdToTcmId).map(Number);

        if (!componentIds.length) {
            return {};
        }

        const componentPresentations = await ContentTridionAdapter.getDynamicComponentPresentations(
            resortAreaCode,
            namespaceId,
            publicationId,
            componentIds,
            templateId,
            publicationType
        );

        const lookup: Record<string, ContentGraphQlLogicModel> = {};
        const preserveSpace = true;
        const preserveTagsAndQuotes = true;

        for (const [itemId, tcmId] of Object.entries(itemIdToTcmId)) {
            const presentation = componentPresentations[`component${itemId}`];

            if (!presentation?.rawContent?.data) {
                continue;
            }

            const flattened = TridionRawContentUtility.flatten(
                presentation.rawContent.data,
                undefined,
                preserveSpace,
                extendCl,
                preserveTagsAndQuotes
            );

            if (flattened) {
                lookup[tcmId] = flattened;
            }
        }

        return lookup;
    }

    /**
     * Returns a record value or an empty record.
     *
     * @param value source value
     * @returns source record or empty record
     */
    private static recordOrEmpty(value: unknown): TridionFlattenedFieldsLogicModel {
        return this.isRecord(value) ? value : {};
    }

    /**
     * Returns a record value or undefined.
     *
     * @param value source value
     * @returns source record or undefined
     */
    private static recordOrUndefined(value: unknown): TridionFlattenedFieldsLogicModel | undefined {
        return this.isRecord(value) ? value : undefined;
    }

    /**
     * Returns only record entries from an array value.
     *
     * @param value source value
     * @returns record entries or an empty array
     */
    private static recordArray(value: unknown): TridionFlattenedFieldsLogicModel[] {
        return Array.isArray(value) ? value.filter((entry) => this.isRecord(entry)) : [];
    }

    /**
     * Returns a string value or undefined.
     *
     * @param value source value
     * @returns source string or undefined
     */
    private static stringOrUndefined(value: unknown): string | undefined {
        return typeof value === "string" ? value : undefined;
    }

    /**
     * Checks whether a value is a non-null object record.
     *
     * @param value source value
     * @returns true when the value is a record
     */
    private static isRecord(value: unknown): value is TridionFlattenedFieldsLogicModel {
        return value !== null && typeof value === "object" && !Array.isArray(value);
    }

    /**
     * Checks whether a record has a component TCM ID.
     *
     * @param value source value
     * @returns true when the record contains a component TCM ID
     */
    private static isRecordWithTcmId(value: unknown): value is TridionFlattenedFieldsLogicModel {
        return this.isRecord(value) && typeof value.tcmId === "string";
    }
}
