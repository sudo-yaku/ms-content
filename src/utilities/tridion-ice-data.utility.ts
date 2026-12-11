import { TridionComponentPresentationEdgeResponseModel } from "@udx-node/tridion-connector";
import { ContentNotFoundError } from "../errors";
import { IceDataComponentLogicModel } from "../models/logic/ice-data-component.logic.model";
import { IceDataFieldLogicModel } from "../models/logic/ice-data-field.logic.model";
import { TridionPublishDateUtility } from "./tridion-publish-date.utility";
import { TridionRichTextUtility } from "./tridion-rich-text.utility";

export class TridionIceDataUtility {

    /**
     * A helper utility to parse the ice data
     *
     * @param edges the edgesto parse the ice data of
     * @returns the parsed data ready for transformation
     */
    public static parseIceDataEdges(edges: TridionComponentPresentationEdgeResponseModel[]): Record<string, string> {
        let resData: Record<string, string> = {};
        let latestPublishDate: Date | undefined;
        let lastPublishedAt = "";

        edges.sort((edgeA, edgeB) =>
            (TridionPublishDateUtility.parseTimestamp(edgeB) ?? 0) - (TridionPublishDateUtility.parseTimestamp(edgeA) ?? 0));

        for (const edge of edges) {
            if (!edge.node) {
                continue;
            }
            const currEdgeDate = new Date(edge.node.component?.lastPublishDate ?? "");
            const edgeData = edge.node.rawContent?.data;
            if (!(this.isDataEnvelope(edgeData) && "Component" in edgeData)) {
                continue;
            }
            const component = edgeData.Component;
            if (this.isResourceListComponent(component)) {
                const parsedData = this.parseResourceList(component, resData);
                resData = { ...resData, ...parsedData };
            } else if (this.isIceDataGenericComponent(component)) {
                const parsedData = this.parseNonResourceList(component, resData);
                resData = { ...resData, ...parsedData };
            } else {
                continue;
            }
            if (latestPublishDate === undefined || currEdgeDate > latestPublishDate) {
                latestPublishDate = currEdgeDate;
                lastPublishedAt = edge.node.component?.lastPublishDate ?? "";
            }

        }
        if (Object.keys(resData).length === 0) {
            throw new ContentNotFoundError("/resort-areas/{resortAreaCode}/content-type-graph-ql", "content-type");
        }
        resData["LastPublishedAt"] = lastPublishedAt.replace(/\.\d{3}/, "");
        return resData;
    }

    /**
     * A smaller helper method to parse a resource list component
     *
     * @param component The current component to parse
     * @param parentData the existing data record to not overwrite
     * @returns the parsed component data
     **/
    private static parseResourceList(component: IceDataComponentLogicModel, parentData: Record<string, string>): Record<string, string> {
        const resData: Record<string, string> = {};
        for (const field in component.Fields) {
            if (!(field in component.Fields)) {
                continue;
            }
            const fieldData: IceDataFieldLogicModel = component.Fields[field as keyof typeof component.Fields];
            for (const embed of fieldData.EmbeddedValues) {
                const key = embed.Key.Values[0];
                const value = embed.Value.Values;
                const finalValue = [];
                let allAreTcmReplacements = true;
                const altReplacements = [];
                for (const val of value) {
                    if (/tcm:/.test(val)) {
                        const resolvedLinkedValue = embed.Value.LinkedComponentValues.find((linked) => linked.Id === val);
                        if (!resolvedLinkedValue) {
                            continue;
                        }
                        finalValue.push(resolvedLinkedValue.Multimedia.Url);
                        if (resolvedLinkedValue.MetadataFields?.alt) {
                            altReplacements.push(resolvedLinkedValue.MetadataFields.alt.Values[0]);
                        }
                    } else {
                        allAreTcmReplacements = false;
                        finalValue.push(TridionRichTextUtility.stripRedundantNamespace(TridionRichTextUtility.decodeXmlEntities(val, true)));
                    }
                }
                if (!this.keyIsInDataOrParent(resData, parentData, key)) {
                    resData[key] = finalValue.length === 1
                        ? finalValue[0]
                        : JSON.stringify(finalValue);
                }
                const altValue = altReplacements.length === 1
                    ? altReplacements[0]
                    : JSON.stringify(altReplacements);
                const altKey = `${key}Alt`;
                if (allAreTcmReplacements && value.length > 1 || altValue !== "[]" && !this.keyIsInDataOrParent(resData, parentData, altKey)) {
                    resData[altKey] = altValue;
                }
            }

        }
        return resData;
    }

    /**
     * A smaller helper method to parse a more generic component
     *
     * @param component The current component to parse
     * @param parentData the existing data record to not overwrite
     * @returns the parsed component data
     **/
    private static parseNonResourceList(component: IceDataComponentLogicModel, parentData: Record<string, string>): Record<string, string> {
        const resData: Record<string, string> = {};
        const type = component?.MetadataFields?.Type?.KeywordValues[0].Key;
        if (!type) {
            return {};
        }
        for (const field in component.Fields) {
            if (!(field in component.Fields)) {
                continue;
            }
            const fieldObj = component.Fields[field];
            const key = `${type}${fieldObj.Name}`;
            const value = fieldObj.Values[0];
            const finalValue = [];
            const altReplacements = [];
            if (/tcm:/.test(value)) {
                const resolvedLinkedValue = fieldObj.LinkedComponentValues.find((linked: { Id: string }) => linked.Id === value);
                if (!resolvedLinkedValue) {
                    continue;
                }
                finalValue.push(resolvedLinkedValue.Multimedia.Url);
                if (resolvedLinkedValue.MetadataFields?.alt) {
                    altReplacements.push(resolvedLinkedValue.MetadataFields.alt.Values[0]);
                }
                finalValue.push(TridionRichTextUtility.decodeXmlEntities(value, true));
            } else {
                finalValue.push(value);
            }
            if (!this.keyIsInDataOrParent(resData, parentData, key)) {
                resData[key] = TridionRichTextUtility.stripRedundantNamespace(finalValue[0]);
            }
            const altKey = `${key}Alt`;
            if (!this.keyIsInDataOrParent(resData, parentData, altKey) && altReplacements.length) {
                resData[altKey] = altReplacements[0];
            }
        }
        for (const metaKey in component.MetadataFields) {
            if (!(metaKey in component.MetadataFields)) {
                continue;
            }
            if (metaKey === "Type") {
                continue;
            }
            const metaObj = component.MetadataFields[metaKey];
            if (!metaObj) {
                continue;
            }
            const key = `${type}${metaObj.Name}`;
            let value: string;
            if (metaObj.LinkedComponentValues.length > 0) {
                value = metaObj.LinkedComponentValues[0].Multimedia.Url;
            } else if (metaObj.KeywordValues.length > 0) {
                value = metaObj.KeywordValues[0].Key;
            } else {
                value = metaObj.Values[0];
            }
            if (!this.keyIsInDataOrParent(resData, parentData, key)) {
                resData[key] = TridionRichTextUtility.stripRedundantNamespace(value);
            }

        }
        return resData;
    }

    /**
     * A helper utility to search objects for a key
     *
     * @param currData the current data object
     * @param parentData the parent data object
     * @param key the key to search for
     * @returns a boolean for if the key exists in either object
     **/
    private static keyIsInDataOrParent(
        currData: Record<string, string>,
        parentData: Record<string, string>,
        key: string
    ): boolean {
        return (key in currData) || (key in parentData);
    }

    /**
     * A helper utility to ensure data is an generic data component
     *
     * @param component the data to check the structure of
     * @returns if the data is of the right type
     */
    private static isIceDataGenericComponent(component: unknown): component is IceDataComponentLogicModel {
        if (!this.isDataEnvelope(component)) {
            return false;
        }
        if (!("Schema" in component && typeof component.Schema === "object" && component.Schema !== null)) {
            return false;
        }
        return true;
    }

    /**
     * A helper utility to ensure data is an object and not null
     *
     * @param data the data to check the structure of
     * @returns if the data is of the right type
     */
    private static isDataEnvelope(data: unknown): data is Record<string, unknown> {
        return typeof data === "object" && data !== null;
    }

    /**
     * A helper utility to provide security in knowing that we have the correct structure
     *
     * @param component the component to check the structure of
     * @returns if the data is the right shape
     */
    private static isResourceListComponent(component: unknown): component is IceDataComponentLogicModel {
        if (component === null || typeof component !== "object") {
            return false;
        }
        if (!("Schema" in component && typeof component.Schema === "object" && component.Schema !== null)) {
            return false;
        }
        return "Title" in component.Schema && component.Schema.Title === "ICE - Resource List";
    }
}
