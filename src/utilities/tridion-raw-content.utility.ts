import { TridionComponentPresentationEdgeResponseModel } from "@udx-node/tridion-connector";
import { logger } from "../logger";
import {
    ContentGraphQlLogicModel,
    ResolvedUrlLookupLogicModel,
    TridionFlattenedFieldsLogicModel,
    TridionRawComponentLogicModel,
    TridionRawContentEnvelopeLogicModel,
    TridionRawFieldLogicModel,
    TridionRawKeywordValueLogicModel
} from "../models/logic";
import { TcmIdUtility } from "./tcm-id.utility";
import { TridionPublishDateUtility } from "./tridion-publish-date.utility";
import { TridionRichTextUtility } from "./tridion-rich-text.utility";

/**
 * Utility for converting Tridion GraphQL raw content to the content service model.
 */
export class TridionRawContentUtility {
    private static readonly PRESERVE_KEYWORD_SHAPE_FIELD_NAMES = ["componentTemplate"];
    private static readonly KEYWORD_COMMA_JOIN_FIELD_NAMES = [
        "image_kind",
        "disable_locales",
        "game_restrictions",
        "Warning",
        "Type",
        "ProvidedServices",
        "ServiceType",
        "MFDOOptions",
        "DealAcceptane"
    ];
    private static readonly KEYWORD_OBJECT_ARRAY_FIELD_NAMES = ["categories"];
    private static readonly JSON_STRINGIFIED_ARRAY_FIELD_NAMES = ["mfdo_menu_url_params", "terminal_ids", "tags", "attractionpois"];
    private static readonly JSON_STRINGIFIED_ARRAY_PRESERVE_IF_SINGLE_FIELD_NAMES = ["attractionpois", "tags"];
    private static readonly MULTIMEDIA_ALT_FIELD_NAMES = ["CartLogo", "HeaderLogo", "TypeHeaderLineLogo", "Media", "iconImage"];
    // REST publishes these component links as tcm ids only, so extendcl=false must not expand them.
    // Other link fields stay expanded because REST embeds their content regardless of extendcl.
    // Add new MFO group link fields here when a REST/GraphQL payload mismatch is reported.
    private static readonly TCM_ID_LINK_FIELD_NAMES = ["ModifierItems", "VariantItems"];
    // Extract ResolvedUrl from multimedia array fields (linked component objects with ResolvedUrl property)
    private static readonly MULTIMEDIA_RESOLVED_URL_FIELD_NAMES = ["Image"];

    /**
     * Checks whether a value has the Tridion GraphQL raw content envelope shape.
     *
     * @param value the value to check
     * @returns true if the value is a raw content envelope
     */
    public static isTridionRawContentEnvelopeModel(value: unknown): value is TridionRawContentEnvelopeLogicModel {
        return this.isRecord(value) && this.isRecord(value.Component);
    }

    /**
     * Picks the newest Tridion edge for each logical content identifier.
     *
     * @param edges component-presentation edges
     * @returns one preferred edge per content identifier
     */
    public static pickLatestEdges<T extends TridionComponentPresentationEdgeResponseModel>(
        edges: readonly T[] | undefined
    ): T[] {
        const edgesByContentId = new Map<string, T[]>();

        for (const edge of edges ?? []) {
            const rawContent = edge?.node?.rawContent?.data;
            if (!this.isTridionRawContentEnvelopeModel(rawContent)) {
                continue;
            }
            const contentId = this.parseContentId(rawContent) ?? rawContent.Component?.Id;
            if (typeof contentId !== "string") {
                continue;
            }
            const matchingEdges = edgesByContentId.get(contentId) ?? [];
            matchingEdges.push(edge);
            edgesByContentId.set(contentId, matchingEdges);
        }

        return Array.from(edgesByContentId.values())
            .map((matchingEdges) => this.pickLatestEdge(matchingEdges))
            .filter((edge): edge is T => edge !== undefined);
    }

    /**
     * Flattens Tridion GraphQL raw content.
     *
     * @param rawContent the GraphQL raw content envelope
     * @param resolvedUrlByTcmId optional lookup from component tcm id to a pre-fetched resolved URL
     * @param preserveSpace whether rich-text fields reproduce the REST response's double-space
     * namespace artifact (content-by-ids); pass `false` for clean stripping (content-by-schema)
     * @param extendCl whether linked components are expanded instead of returned as tcm ids
     * @param preserveTagsAndQuotes whether quot, lt, and gt entities remain encoded to match the REST response
     * @returns the flattened content or undefined if the required fields are missing
     */
    public static flatten(
        rawContent: unknown,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        preserveSpace = true,
        extendCl = true,
        preserveTagsAndQuotes = false
    ): ContentGraphQlLogicModel | undefined {
        const operationId = "TridionRawContentUtility.flatten";
        logger.info(`${operationId}: Entered`);

        if (!this.isTridionRawContentEnvelopeModel(rawContent)) {
            return undefined;
        }

        const component = rawContent.Component;
        if (!component) {
            return undefined;
        }

        const metadataFields = this.flattenFields(
            component.MetadataFields,
            undefined,
            preserveSpace,
            extendCl,
            preserveTagsAndQuotes
        );
        const contentId = metadataFields.contentId;
        const schemaRootName = component.Schema?.RootElementName;

        if (!contentId || !schemaRootName || typeof contentId !== "string") {
            return undefined;
        }

        const resolvedUrl = this.extractResolvedUrl(component, resolvedUrlByTcmId);

        return {
            id: contentId,
            schema: schemaRootName,
            data: {
                ...this.flattenFields(component.Fields, resolvedUrlByTcmId, preserveSpace, extendCl, preserveTagsAndQuotes),
                ...metadataFields,
                schemaRootName,
                tcmId: component.Id,
                ResolvedUrl: resolvedUrl
            }
        };
    }

    /**
     * Picks the newest Tridion edge by `node.component.lastPublishDate`.
     * Equal publication dates are resolved by the highest numeric `Component.Id(tcm)` item value.
     *
     * @param edges component-presentation edges
     * @returns the preferred edge, or undefined when edges is empty
     */
    private static pickLatestEdge<T extends TridionComponentPresentationEdgeResponseModel>(
        edges: readonly T[] | undefined
    ): T | undefined {
        let selectedEdge: T | undefined;
        let selectedTimestamp: number | undefined;
        let selectedTcmItemId: number | undefined;

        for (const edge of edges ?? []) {
            const rawContentEnvelope = edge?.node?.rawContent?.data;
            if (!this.isTridionRawContentEnvelopeModel(rawContentEnvelope)) {
                continue;
            }
            const timestamp = TridionPublishDateUtility.parseTimestamp(edge);
            const tcmItemId = TcmIdUtility.parseItemId(rawContentEnvelope.Component?.Id);
            const hasNewerPublication = timestamp !== undefined &&
                (selectedTimestamp === undefined || timestamp > selectedTimestamp);
            const hasHigherTcmOnTie = timestamp === selectedTimestamp &&
                tcmItemId !== undefined &&
                (selectedTcmItemId === undefined || tcmItemId > selectedTcmItemId);

            if (selectedEdge === undefined || hasNewerPublication || hasHigherTcmOnTie) {
                selectedEdge = edge;
                selectedTimestamp = timestamp;
                selectedTcmItemId = tcmItemId;
            }
        }

        return selectedEdge;
    }

    /**
     * Flattens a Tridion Fields map.
     *
     * @param fields the Tridion fields map
     * @param resolvedUrlByTcmId optional lookup from component tcm id to a pre-fetched resolved URL
     * @param preserveSpace whether rich-text fields reproduce the REST response's double-space artifact
     * @param extendCl whether linked components are expanded instead of returned as tcm ids
     * @param preserveTagsAndQuotes whether quot, lt, and gt entities remain encoded to match the REST response
     * @returns the flattened field values keyed by field name
     */
    private static flattenFields(
        fields: unknown,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        preserveSpace = true,
        extendCl = true,
        preserveTagsAndQuotes = false
    ): TridionFlattenedFieldsLogicModel {
        const result: TridionFlattenedFieldsLogicModel = {};
        if (!this.isRecord(fields)) {
            return result;
        }
        for (const [fieldName, field] of Object.entries(fields)) {
            result[fieldName] = this.flattenField(
                field,
                resolvedUrlByTcmId,
                fieldName,
                preserveSpace,
                extendCl,
                preserveTagsAndQuotes
            );
            if (TridionRawContentUtility.MULTIMEDIA_ALT_FIELD_NAMES.includes(fieldName)) {
                const alt = this.extractMultimediaAlt(field, preserveSpace, preserveTagsAndQuotes);
                if (typeof alt === "string" && alt.length > 0) {
                    result[`${fieldName}Alt`] = alt;
                }
            }
            if (TridionRawContentUtility.MULTIMEDIA_RESOLVED_URL_FIELD_NAMES.includes(fieldName)) {
                const multimediaValue = result[fieldName];
                if (Array.isArray(multimediaValue) && multimediaValue.length > 0) {
                    const firstMedia = multimediaValue[0];
                    if (this.isRecord(firstMedia) && typeof firstMedia.ResolvedUrl === "string") {
                        result[fieldName] = firstMedia.ResolvedUrl;
                    }
                }
            }
        }
        return result;
    }

    /**
     * Flattens Tridion field value.
     *
     * @param field the Tridion field value
     * @param resolvedUrlByTcmId optional lookup from component tcm id to a pre-fetched resolved URL
     * @param fieldName optional field name for shape handling
     * @param preserveSpace whether rich-text fields reproduce the REST response's double-space artifact
     * @param extendCl whether linked components are expanded instead of returned as tcm ids
     * @param preserveTagsAndQuotes whether quot, lt, and gt entities remain encoded to match the REST response
     * @returns the flattened value for the field
     */
    private static flattenField(
        field: unknown,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        fieldName?: string,
        preserveSpace = true,
        extendCl = true,
        preserveTagsAndQuotes = false
    ): unknown {
        // Primitive values (and null) are already in the expected output shape.
        if (!this.isTridionRawFieldWrapper(field)) {
            return field;
        }

        const wrapper = field;

        if (Array.isArray(wrapper?.LinkedComponentValues) && wrapper.LinkedComponentValues.length > 0) {
            const returnTcmIds = this.shouldReturnTcmIds(fieldName, extendCl);
            const flattenedLinks = wrapper.LinkedComponentValues.map((linked) =>
                this.flattenLinkedComponent(
                    linked,
                    resolvedUrlByTcmId,
                    preserveSpace,
                    extendCl,
                    returnTcmIds,
                    preserveTagsAndQuotes
                )
            );

            if (flattenedLinks.every((value): value is string => typeof value === "string")) {
                return this.formatStringLinkedComponents(flattenedLinks, wrapper.LinkedComponentValues, returnTcmIds);
            }

            return flattenedLinks;
        }

        if (Array.isArray(wrapper?.EmbeddedValues) && wrapper.EmbeddedValues.length > 0) {
            return wrapper.EmbeddedValues.map((embedded) =>
                this.flattenFields(embedded, resolvedUrlByTcmId, preserveSpace, extendCl, preserveTagsAndQuotes)
            );
        }

        // Fields listed in PRESERVE_KEYWORD_SHAPE_FIELD_NAMES keep their { name, key, Meta } shape.
        const wrapperHasKeywordValues =
            (wrapperInst: TridionRawFieldLogicModel): wrapperInst is
                TridionRawFieldLogicModel & {
                    KeywordValues: TridionRawKeywordValueLogicModel[];
                } => Array.isArray(wrapperInst.KeywordValues) &&
                wrapperInst.KeywordValues.length > 0;
        const keywordValuesHasLength = wrapperHasKeywordValues(wrapper);
        if (
            typeof fieldName === "string" &&
            TridionRawContentUtility.PRESERVE_KEYWORD_SHAPE_FIELD_NAMES.includes(fieldName) &&
            keywordValuesHasLength
        ) {
            const firstKeyword = wrapper.KeywordValues[0];
            const firstName = Array.isArray(wrapper.Values) && typeof wrapper.Values[0] === "string"
                ? wrapper.Values[0]
                : undefined;
            return {
                name: firstName,
                key: firstKeyword.Key,
                Meta: firstKeyword?.MetadataFields
                    ? this.flattenFields(
                        firstKeyword.MetadataFields,
                        resolvedUrlByTcmId,
                        preserveSpace,
                        extendCl,
                        preserveTagsAndQuotes
                    )
                    : {}
            };
        }

        if (keywordValuesHasLength) {
            const keys = wrapper.KeywordValues
                .map((keyword) => keyword?.Key)
                .filter((key): key is string => typeof key === "string");

            // Fields listed in KEYWORD_COMMA_JOIN_FIELD_NAMES emit a comma-joined
            // string of keyword Keys (e.g. "key1,key2,key3") instead of a JSON array.
            if (
                typeof fieldName === "string" &&
                TridionRawContentUtility.KEYWORD_COMMA_JOIN_FIELD_NAMES.includes(fieldName)
            ) {
                return keys.join(",");
            }

            // Fields listed in KEYWORD_OBJECT_ARRAY_FIELD_NAMES emit a
            // [{ name: Key, value: display }] object array where display
            // is Values[i] when present, otherwise the keyword Description.
            if (
                typeof fieldName === "string" &&
                TridionRawContentUtility.KEYWORD_OBJECT_ARRAY_FIELD_NAMES.includes(fieldName)
            ) {
                return wrapper.KeywordValues.map((keyword, index) => {
                    const displayFromValues = Array.isArray(wrapper.Values) &&
                        typeof wrapper.Values[index] === "string"
                        ? wrapper.Values[index]
                        : undefined;
                    const displayFromDescription = typeof keyword?.Description === "string"
                        ? keyword.Description
                        : undefined;
                    return {
                        name: keyword?.Key,
                        value: displayFromValues ?? displayFromDescription
                    };
                });
            }

            if (keys.length === 1) {
                return keys[0];
            }
            return JSON.stringify(keys);
        }

        return this.normalizeFieldValues(wrapper, resolvedUrlByTcmId, fieldName, preserveSpace, preserveTagsAndQuotes);
    }

    /**
     * Normalizes the response value from Tridion's GraphQL response.
     *
     * @param wrapper the Tridion field value
     * @param resolvedUrlByTcmId optional lookup from component tcm id to a pre-fetched resolved URL
     * @param fieldName optional field name for shape handling
     * @param preserveSpace whether rich-text fields reproduce the REST response's double-space artifact
     * @param preserveTagsAndQuotes whether quot, lt, and gt entities remain encoded to match the REST response
     * @returns the flattened value for the field
     */
    private static normalizeFieldValues(
        wrapper: TridionRawFieldLogicModel,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        fieldName?: string,
        preserveSpace = true,
        preserveTagsAndQuotes = false
    ): unknown {
        if (Array.isArray(wrapper?.Values)) {
            const normalizedValues = wrapper.Values.map((value) =>
                TridionRichTextUtility.normalize(value, resolvedUrlByTcmId, preserveSpace, preserveTagsAndQuotes)
            );
            if (
                typeof fieldName === "string" &&
                TridionRawContentUtility.JSON_STRINGIFIED_ARRAY_FIELD_NAMES.includes(fieldName)
            ) {
                if (TridionRawContentUtility.JSON_STRINGIFIED_ARRAY_PRESERVE_IF_SINGLE_FIELD_NAMES.includes(fieldName) && normalizedValues.length === 1) {
                    return normalizedValues[0];
                }
                return JSON.stringify(normalizedValues);
            }
            return normalizedValues.length === 1 ? normalizedValues[0] : normalizedValues.join(",");
        }
        return undefined;
    }

    /**
     * Checks whether a linked component field is returned as tcm ids.
     *
     * @param fieldName the field name owning the linked components
     * @param extendCl whether linked components are expanded
     * @returns true when the field must collapse to tcm ids
     */
    private static shouldReturnTcmIds(fieldName: string | undefined, extendCl: boolean): boolean {
        const operationId = "TridionRawContentUtility.shouldReturnTcmIds";
        if (extendCl || typeof fieldName !== "string") {
            return false;
        }

        const returnTcmIds = TridionRawContentUtility.TCM_ID_LINK_FIELD_NAMES.includes(fieldName);
        if (!returnTcmIds) {
            // Traceability for the next REST/GraphQL mismatch on an unlisted link field.
            logger.debug("Expanding linked field not listed for tcm id collapsing", { fieldName }, operationId);
        }

        return returnTcmIds;
    }

    /**
     * Formats linked component strings using the legacy REST response shape.
     *
     * @param values flattened linked component values
     * @param components the linked Tridion components
     * @param returnTcmIds whether linked components should be returned as tcm ids
     * @returns a scalar, array, or comma-separated tcm ids
     */
    private static formatStringLinkedComponents(
        values: string[],
        components: TridionRawComponentLogicModel[],
        returnTcmIds: boolean
    ): string | string[] {
        if (values.length === 1) {
            return values[0];
        }

        const hasMultimedia = components.some((component) => {
            const multimediaUrl = component.Multimedia?.Url;
            return typeof multimediaUrl === "string" && multimediaUrl.length > 0;
        });

        return returnTcmIds && !hasMultimedia ? values.join(",") : values;
    }

    /**
     * Flattens a linked Tridion component.
     *
     * @param component the linked Tridion component
     * @param resolvedUrlByTcmId optional lookup from component tcm id to a pre-fetched resolved URL
     * @param preserveSpace whether rich-text fields reproduce the REST response's double-space artifact
     * @param extendCl whether nested linked components are expanded instead of returned as tcm ids
     * @param returnTcmId whether the linked component is returned as a tcm id
     * @param preserveTagsAndQuotes whether quot, lt, and gt entities remain encoded to match the REST response
     * @returns the multimedia URL or flattened component fields
     */
    private static flattenLinkedComponent(
        component: TridionRawComponentLogicModel,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        preserveSpace = true,
        extendCl = true,
        returnTcmId = false,
        preserveTagsAndQuotes = false
    ): TridionFlattenedFieldsLogicModel | string {
        const multimediaUrl = component.Multimedia?.Url;
        if (typeof multimediaUrl === "string" && multimediaUrl.length > 0) {
            return multimediaUrl;
        }

        if (returnTcmId && typeof component.Id === "string") {
            return component.Id;
        }
        const flattenedFields = this.flattenFields(
            component.Fields,
            resolvedUrlByTcmId,
            preserveSpace,
            extendCl,
            preserveTagsAndQuotes
        );
        const flattenedMetadataFields = this.flattenFields(
            component.MetadataFields,
            resolvedUrlByTcmId,
            preserveSpace,
            extendCl,
            preserveTagsAndQuotes
        );

        // Keep ResolvedUrl in the linked component shape for downstream transforms.
        const resolvedUrl = this.extractResolvedUrl(component, resolvedUrlByTcmId);

        return {
            ...flattenedFields,
            ...flattenedMetadataFields,
            schemaRootName: component.Schema?.RootElementName,
            tcmId: component.Id,
            ResolvedUrl: resolvedUrl
        };
    }

    /**
     * Extracts the resolved URL from a component.
     *
     * Prefers a value from the provided lookup (keyed by the component's tcm id),
     * then falls back to the component's own ResolvedUrl (REST envelope), then to an empty string.
     *
     * @param component the Tridion component
     * @param resolvedUrlByTcmId optional lookup from component tcm id to a pre-fetched resolved URL
     * @returns the resolved URL or an empty string if it is not present
     */
    private static extractResolvedUrl(
        component: TridionRawComponentLogicModel,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel
    ): string {
        if (resolvedUrlByTcmId && typeof component.Id === "string") {
            const mapped = resolvedUrlByTcmId[component.Id];
            if (typeof mapped === "string" && mapped.length > 0) {
                return mapped;
            }
        }
        return typeof component.ResolvedUrl === "string" ? component.ResolvedUrl : "";
    }

    /**
     * Extracts the logical content identifier used to group component versions.
     *
     * @param rawContent validated raw Tridion content envelope
     * @returns the logical content identifier, or undefined when it is missing
     */
    private static parseContentId(rawContent: TridionRawContentEnvelopeLogicModel): string | undefined {
        const metadataFields = rawContent.Component?.MetadataFields;
        if (!this.isRecord(metadataFields)) {
            return undefined;
        }
        const contentId = metadataFields.contentId;
        if (!this.isRecord(contentId) || !Array.isArray(contentId.Values)) {
            return undefined;
        }
        const value = contentId.Values[0];
        return typeof value === "string" ? value : undefined;
    }

    /**
     * Checks whether a value is a non-array object.
     *
     * @param value the value to check
     * @returns true if the value is a record
     */
    private static isRecord(value: unknown): value is TridionFlattenedFieldsLogicModel {
        return value !== null && typeof value === "object" && !Array.isArray(value);
    }

    /**
     * Checks whether a value is a Tridion raw field wrapper.
     *
     * @param value the value to check
     * @returns true if the value is a Tridion raw field wrapper
     */
    private static isTridionRawFieldWrapper(value: unknown): value is TridionRawFieldLogicModel {
        return value !== null && typeof value === "object";
    }

    /**
     * Extracts the linked component's metadata `alt` value.
     *
     * @param field the Tridion field value
     * @param preserveSpace whether rich-text fields reproduce the REST response's double-space artifact
     * @param preserveTagsAndQuotes whether quot, lt, and gt entities remain encoded to match the REST response
     * @returns the alt text, or undefined when it is missing
     */
    private static extractMultimediaAlt(
        field: unknown,
        preserveSpace = true,
        preserveTagsAndQuotes = false
    ): string | undefined {
        if (
            this.isTridionRawFieldWrapper(field) &&
            Array.isArray(field.LinkedComponentValues) &&
            field.LinkedComponentValues.length > 0
        ) {
            const metadataFields = field.LinkedComponentValues[0]?.MetadataFields;
            if (!this.isRecord(metadataFields)) {
                return undefined;
            }
            const alt = metadataFields.alt;
            if (
                this.isRecord(alt) &&
                Array.isArray(alt.Values) &&
                typeof alt.Values[0] === "string"
            ) {
                const normalized = TridionRichTextUtility.normalize(
                    alt.Values[0],
                    undefined,
                    preserveSpace,
                    preserveTagsAndQuotes
                );
                return typeof normalized === "string" ? normalized : undefined;
            }
        }
        return undefined;
    }
}

