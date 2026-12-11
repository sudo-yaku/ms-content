import { TridionComponentPresentationEdgeResponseModel } from "@udx-node/tridion-connector";
import { DateTime } from "luxon";
import { logger } from "../logger";
import { TridionFlattenedFieldsLogicModel } from "../models/logic/tridion-flattened-fields.logic.model";
import { TridionRawContentEnvelopeLogicModel } from "../models/logic/tridion-raw-content-envelope.logic.model";
import { TridionRawFieldLogicModel } from "../models/logic/tridion-raw-field.logic.model";
import { TridionRawLabelComponentLogicModel } from "../models/logic/tridion-raw-label-component.logic.model";
import { TridionPublishDateUtility } from "./tridion-publish-date.utility";
import { TridionRichTextUtility } from "./tridion-rich-text.utility";

/** Helpers to turn Tridion's raw GraphQL response into our content label model. */
export class TridionRawContentLabelUtility {
    /**
     * Checks if the value looks like a Tridion envelope with a Component inside.
     *
     * @param value the value to check
     * @returns true if it matches the envelope shape
     */
    public static isTridionRawContentEnvelopeModel(
        value: unknown
    ): value is TridionRawContentEnvelopeLogicModel {
        return this.isRecord(value) && this.isRecord(value.Component);
    }

    /**
     * Flattens the raw Tridion content envelope into a simple key/value map.
     *
     * This utility is intentionally data-only: it does NOT set the label id
     * or LastPublishedAt. Those are owned by the caller so that a single
     * `LastPublishedAt` can be computed across every edge (shared + app)
     * rather than picked from a single component in isolation.
     *
     * @param rawContent the raw GraphQL envelope from Tridion
     * @returns the flattened fields, or `undefined` when the envelope is empty
     */
    public static flatten(rawContent: unknown): TridionFlattenedFieldsLogicModel | undefined {
        const operationId = "TridionRawContentLabelUtility.flatten";
        logger.info(`${operationId}: Entered`);

        const component = this.extractLabelComponent(rawContent);
        if (component === undefined) {
            return undefined;
        }

        // When the same key exists in multiple fields, we prefer Resource,
        // fall back to ResourceRTF, and use the ResourceMultimedia URL only
        // when neither of the other two provided a value.
        const elements: TridionFlattenedFieldsLogicModel = {
            ...this.extractMultimediaPairs(component.Fields?.ResourceMultimedia),
            ...this.extractEmbeddedPairs(component.Fields?.ResourceRTF),
            ...this.extractEmbeddedPairs(component.Fields?.Resource)
        };

        return elements;
    }

    /**
     * Walks every edge in a Tridion GraphQL response once and
     * returns both the flattened element sets and the newest
     * node.component.lastPublishDate seen across those edges.
     *
     * @param edges the edges array from a componentPresentations GraphQL response
     * @returns elementSets in edge and the newest `latestPublishDate`
     */
    public static flattenEdges(
        edges: readonly TridionComponentPresentationEdgeResponseModel[] | undefined
    ): { elementSets: TridionFlattenedFieldsLogicModel[]; latestPublishDate: string | undefined } {
        // Newest components must be processed first so duplicate keys keep their newest value.
        const sortedEdges = [...(edges ?? [])].sort(
            (left, right) => this.toPublishTimestamp(right) - this.toPublishTimestamp(left)
        );

        // Tracks keys already claimed by a newer component so older components cannot overwrite them.
        const seenKeys = new Set<string>();
        const elementSets: TridionFlattenedFieldsLogicModel[] = [];

        for (const edge of sortedEdges) {
            const elements = this.flatten(edge?.node?.rawContent?.data);
            if (elements === undefined) {
                continue;
            }
            elementSets.push(Object.fromEntries(
                Object.entries(elements).filter(([key]) => {
                    if (seenKeys.has(key)) {
                        return false;
                    }
                    seenKeys.add(key);
                    return true;
                })
            ));
        }

        return {
            elementSets,
            latestPublishDate: this.toSecondPrecisionIso(sortedEdges[0]?.node?.component?.lastPublishDate)
        };
    }

    /**
     * Converts an edge's component publish date into a sortable timestamp.
     *
     * @param edge the component-presentation edge
     * @returns date as sortable number, or negative infinity so undated edges sort last
     */
    private static toPublishTimestamp(edge: TridionComponentPresentationEdgeResponseModel): number {
        return TridionPublishDateUtility.parseTimestamp(edge) ?? Number.NEGATIVE_INFINITY;
    }

    /**
     * Drops the milliseconds from a publish date while keeping its original offset.
     *
     * @param lastPublishDate the raw component publish date
     * @returns the formatted date, or undefined when the date is missing or invalid
     */
    private static toSecondPrecisionIso(lastPublishDate: string | undefined): string | undefined {
        const parsed = DateTime.fromISO(lastPublishDate ?? "", { setZone: true });
        if (!parsed.isValid) {
            return undefined;
        }
        return parsed.startOf("second").toISO({ suppressMilliseconds: true }) ?? undefined;
    }

    /**
     * Validates the raw envelope + Component shape in one place and returns
     * the typed label component when both checks pass.
     *
     * @param rawContent the raw GraphQL envelope from Tridion
     * @returns the typed label component, or `undefined` when the shape is invalid
     */
    private static extractLabelComponent(
        rawContent: unknown
    ): TridionRawLabelComponentLogicModel | undefined {
        if (!this.isTridionRawContentEnvelopeModel(rawContent)) {
            return undefined;
        }
        const component = rawContent.Component;
        if (!this.isTridionRawLabelComponent(component)) {
            return undefined;
        }
        return component;
    }

    /**
     * Pulls key/value pairs from Resource or ResourceRTF fields.
     *
     * @param wrapper the raw field wrapper
     * @returns the flattened fields
     */
    private static extractEmbeddedPairs(
        wrapper: TridionRawFieldLogicModel | undefined
    ): TridionFlattenedFieldsLogicModel {
        return this.buildFlattenedFields(wrapper, (pair) => this.toEmbeddedPair(pair));
    }

    /**
     * Pulls key/URL pairs from ResourceMultimedia fields.
     *
     * @param wrapper the raw multimedia field wrapper
     * @returns the flattened fields
     */
    private static extractMultimediaPairs(
        wrapper: TridionRawFieldLogicModel | undefined
    ): TridionFlattenedFieldsLogicModel {
        return this.buildFlattenedFields(wrapper, (pair) => this.toMultimediaPair(pair));
    }

    /**
     * Loops over the embedded values and builds the flat key/value map.
     *
     * @param wrapper the raw field wrapper
     * @param toPair converts a raw pair into a [key, value] tuple
     * @returns the flattened fields
     */
    private static buildFlattenedFields(
        wrapper: TridionRawFieldLogicModel | undefined,
        toPair: (pair: unknown) => [string, string] | undefined
    ): TridionFlattenedFieldsLogicModel {
        const embedded = wrapper?.EmbeddedValues;
        if (!Array.isArray(embedded)) {
            return {};
        }

        const pairs = embedded
            .map(toPair)
            .filter((entry): entry is [string, string] => entry !== undefined);

        // Keep only the first time we see each key.
        const firstWins = pairs.filter(
            ([key], index) => pairs.findIndex(([existingKey]) => existingKey === key) === index
        );

        return Object.fromEntries(firstWins);
    }

    /**
     * Turns one Resource/ResourceRTF entry into a [key, value] pair.
     *
     * @param pair the raw pair from EmbeddedValues
     * @returns the [key, value] tuple, or undefined if it isn't usable
     */
    private static toEmbeddedPair(pair: unknown): [string, string] | undefined {
        if (!this.isRecord(pair)) {
            return undefined;
        }
        const key = this.firstValue(pair.Key);
        const value = this.firstValue(pair.Value);
        if (typeof key !== "string" || key.length === 0 || typeof value !== "string") {
            return undefined;
        }
        return [key, value];
    }

    /**
     * Turns one ResourceMultimedia entry into a [key, url] pair.
     *
     * @param pair the raw pair from EmbeddedValues
     * @returns the [key, url] tuple, or undefined if it isn't usable
     */
    private static toMultimediaPair(pair: unknown): [string, string] | undefined {
        if (!this.isRecord(pair)) {
            return undefined;
        }
        const key = this.firstValue(pair.Key);
        const value = this.firstMultimediaUrl(pair.Value);
        if (
            typeof key !== "string" ||
            key.length === 0 ||
            typeof value !== "string" ||
            value.length === 0
        ) {
            return undefined;
        }
        return [key, value];
    }

    /**
     * Digs out the URL from the first linked multimedia component.
     *
     * @param field the raw field wrapper
     * @returns the multimedia URL, or undefined if it isn't there
     */
    private static firstMultimediaUrl(field: unknown): unknown {
        if (!this.isRecord(field)) {
            return undefined;
        }
        const linked = field.LinkedComponentValues;
        if (!Array.isArray(linked) || linked.length === 0) {
            return undefined;
        }
        const firstLinked = linked[0];
        if (!this.isRecord(firstLinked)) {
            return undefined;
        }
        const multimedia = firstLinked.Multimedia;
        if (!this.isRecord(multimedia)) {
            return undefined;
        }
        return multimedia.Url;
    }

    /**
     * Grabs the first item out of a Tridion Values array.
     *
     * @param field the raw field wrapper
     * @returns the first value, or undefined if none
     */
    private static firstValue(field: unknown): unknown {
        if (!this.isRecord(field)) {
            return undefined;
        }
        const values = field.Values;
        // Content-labels must match REST's clean namespace stripping, not the
        // content-by-ids double-space artifact, and must preserve markup entities.
        return Array.isArray(values) ? TridionRichTextUtility.normalize(values[0], undefined, false, true) : undefined;
    }

    /**
     * Checks if the value is a plain object (not null, not an array).
     *
     * @param value the value to check
     * @returns true if it's a record-like object
     */
    private static isRecord(value: unknown): value is TridionFlattenedFieldsLogicModel {
        return value !== null && typeof value === "object" && !Array.isArray(value);
    }

    /**
     * Checks if the value looks like a Tridion label component.
     *
     * @param value the value to check
     * @returns true if it matches the label component shape
     */
    private static isTridionRawLabelComponent(
        value: unknown
    ): value is TridionRawLabelComponentLogicModel {
        return value !== null && typeof value === "object" && !Array.isArray(value);
    }
}
