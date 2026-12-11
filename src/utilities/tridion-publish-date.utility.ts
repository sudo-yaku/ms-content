import { TridionComponentPresentationEdgeResponseModel } from "@udx-node/tridion-connector";

/** Shared parsing for a Tridion component-presentation edge's `lastPublishDate`. */
export class TridionPublishDateUtility {
    /**
     * Parses an edge's `node.component.lastPublishDate` into a sortable timestamp.
     *
     * @param edge the component-presentation edge
     * @returns epoch milliseconds, or undefined when the date is missing or invalid
     */
    public static parseTimestamp(
        edge: TridionComponentPresentationEdgeResponseModel | undefined
    ): number | undefined {
        const candidate = edge?.node?.component?.lastPublishDate;
        if (typeof candidate !== "string") {
            return undefined;
        }
        const parsed = Date.parse(candidate);
        return Number.isFinite(parsed) ? parsed : undefined;
    }
}
