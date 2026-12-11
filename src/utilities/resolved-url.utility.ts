import { TridionComponentLinkQueryResponseModel, TridionComponentPresentationEdgeResponseModel } from "@udx-node/tridion-connector";
import { TridionRawComponentLogicModel } from "../models/logic";
import { ResolvedUrlLookupLogicModel } from "../models/logic/resolved-url-lookup.logic.model";
import { TcmIdUtility } from "./tcm-id.utility";

/**
 * Utility for building the resolved-URL lookup used when flattening Tridion GraphQL content.
 *
 * The GraphQL flow does not return `ResolvedUrl` inline, so the service layer:
 * Utility to convert the aliased response into a `tcm id → url` lookup.
 *
 */
export class ResolvedUrlUtility {
    /**
     * Walks the raw component-presentation edges and collects a mapping from
     * numeric Tridion item id (as string key) to the original tcm id string.
     *
     * @param edges the raw component-presentation edges returned from Tridion
     * @returns a mapping from itemId (string form) to the original tcm id
     */
    public static collectItemIdToTcmId(
        edges: TridionComponentPresentationEdgeResponseModel[]
    ): ResolvedUrlLookupLogicModel {
        const itemIdToTcmId = new ResolvedUrlLookupLogicModel();
        for (const edge of edges) {
            const collected = this.collectTcmIds(edge?.node?.rawContent?.data);
            for (const itemIdKey of Object.keys(collected)) {
                if (itemIdToTcmId[itemIdKey] === undefined) {
                    itemIdToTcmId[itemIdKey] = collected[itemIdKey];
                }
            }
        }
        return itemIdToTcmId;
    }

    /**
     * Collects the distinct component item ids that need URL resolution.
     *
     * @param itemIdToTcmId the mapping produced by {@link ResolvedUrlUtility.collectItemIdToTcmId}
     * @returns the numeric component item ids
     */
    public static collectLinkedItemIds(itemIdToTcmId: ResolvedUrlLookupLogicModel): number[] {
        // Keys are always numeric because they originate from TcmIdUtility.parseItemId.
        return Object.keys(itemIdToTcmId).map((itemId) => Number.parseInt(itemId, 10));
    }

    /**
     * Builds a `tcm id → url` lookup Tridion componentLink response.
     *
     * @param itemIdToTcmId the mapping from numeric item id (string key) to original tcm id
     * @param linkResponse the aliased Tridion componentLink response keyed by `component<itemId>`
     * @returns the resolved URL lookup keyed by full tcm id
     */
    public static buildLookupFromLinks(
        itemIdToTcmId: ResolvedUrlLookupLogicModel,
        linkResponse: TridionComponentLinkQueryResponseModel | undefined
    ): ResolvedUrlLookupLogicModel {
        const lookup = new ResolvedUrlLookupLogicModel();
        if (!linkResponse) {
            return lookup;
        }
        for (const itemIdKey of Object.keys(itemIdToTcmId)) {
            const tcmId = itemIdToTcmId[itemIdKey];
            const link = linkResponse[`component${itemIdKey}`];
            if (link && typeof link.url === "string" && link.url.length > 0) {
                lookup[tcmId] = link.url;
            }
        }
        return lookup;
    }

    /**
     * Recursively walks a Tridion raw content envelope and returns a mapping of every
     * component tcm id it finds keyed by the numeric item id (as a string key).
     *
     * @param value the raw content envelope, component, or nested field structure
     * @returns a lookup mapping numeric item id (as string key) to the original tcm id string
     */
    public static collectTcmIds(value: unknown): ResolvedUrlLookupLogicModel {
        const itemIdToTcmId = new ResolvedUrlLookupLogicModel();

        if (typeof value === "string") {
            const tcmIdMatches = value.match(/\btcm:\d+-\d+(?:-\d+)?\b/g) ?? [];
            for (const tcmId of tcmIdMatches) {
                const itemId = this.parseItemIdFromTcmId(tcmId);
                if (itemId !== undefined && itemIdToTcmId[itemId] === undefined) {
                    itemIdToTcmId[itemId] = tcmId;
                }
            }
            return itemIdToTcmId;
        }

        if (Array.isArray(value)) {
            for (const entry of value) {
                const nestedLookup = this.collectTcmIds(entry);
                for (const itemIdKey of Object.keys(nestedLookup)) {
                    if (itemIdToTcmId[itemIdKey] === undefined) {
                        itemIdToTcmId[itemIdKey] = nestedLookup[itemIdKey];
                    }
                }
            }
            return itemIdToTcmId;
        }

        if (!this.isTridionRawComponent(value)) {
            return itemIdToTcmId;
        }

        const record = value;

        const id = record.Id;
        if (typeof id === "string") {
            const itemId = TcmIdUtility.parseItemId(id);
            if (itemId !== undefined) {
                itemIdToTcmId[itemId] = id;
            }
        }

        // Recurse into nested containers (Component, Fields map, LinkedComponentValues, MetadataFields, EmbeddedValues).
        for (const nested of Object.values(record)) {
            if (nested !== null && (typeof nested === "object" || typeof nested === "string")) {
                const nestedLookup = this.collectTcmIds(nested);
                for (const itemIdKey of Object.keys(nestedLookup)) {
                    if (itemIdToTcmId[itemIdKey] === undefined) {
                        itemIdToTcmId[itemIdKey] = nestedLookup[itemIdKey];
                    }
                }
            }
        }

        return itemIdToTcmId;
    }

    /**
     * Parses the item id portion from a Tridion tcm id string (e.g. "tcm:1-2-16" -> "2").
     *
     * @param tcmId the full tcm id string
     * @returns the parsed item id (as string) or undefined if the format is not recognized
     */
    public static parseItemIdFromTcmId(tcmId: string): string | undefined {
        // Expected format: "tcm:<publicationId>-<itemId>-<itemType>" (item type is optional in some payloads).
        const match = /^tcm:\d+-(\d+)(?:-\d+)?$/.exec(tcmId);
        if (!match) {
            return undefined;
        }
        return match[1];
    }

    /**
     * Type guard for a Tridion raw component-shaped object (non-null, non-array object).
     *
     * @param value the value to inspect
     * @returns true when the value can be treated as a `TridionRawComponentLogicModel`
     */
    private static isTridionRawComponent(value: unknown): value is TridionRawComponentLogicModel {
        return value !== null && typeof value === "object" && !Array.isArray(value);
    }
}
