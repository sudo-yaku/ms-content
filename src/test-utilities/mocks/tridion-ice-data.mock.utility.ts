import { TridionComponentPresentationEdgeResponseModel, TridionComponentPresentationsMockUtility } from "@udx-node/tridion-connector";

interface IceDataLinkedComponentValueInput {
    Id: string;
    Multimedia?: { Url: string };
    MetadataFields?: { alt?: { Values: string[] } };
}

interface IceDataResourceListEmbedInput {
    key: string;
    values: string[];
    linkedComponents?: IceDataLinkedComponentValueInput[];
}

interface IceDataGenericFieldInput {
    name: string;
    values: string[];
    linkedComponents?: IceDataLinkedComponentValueInput[];
}

interface IceDataGenericMetadataFieldInput {
    name: string;
    values?: string[];
    keywordValues?: Array<{ Key: string }>;
    linkedComponents?: Array<{ Multimedia: { Url: string } }>;
}

/**
 * Fixtures for `TridionIceDataUtility.parseIceDataEdges`, matching the raw GraphQL
 * `rawContent.data.Component` shapes consumed by `parseResourceList`/`parseNonResourceList`.
 */
export class TridionIceDataMockUtility {
    /**
     * Builds an "ICE - Resource List" component, keyed by an arbitrary top-level field name
     * whose `EmbeddedValues` carry the actual key/value pairs.
     *
     * @param embeds the embedded key/value pairs to place under a single Fields entry
     * @returns the raw Component payload
     */
    public static resourceListComponent(embeds: IceDataResourceListEmbedInput[]): Record<string, unknown> {
        return {
            Schema: { Title: "ICE - Resource List" },
            Fields: {
                resourceList: {
                    EmbeddedValues: embeds.map((embed) => ({
                        Key: { Values: [embed.key] },
                        Value: {
                            Values: embed.values,
                            LinkedComponentValues: embed.linkedComponents ?? []
                        }
                    }))
                }
            }
        };
    }

    /**
     * Builds a generic (non-resource-list) ICE component, driven by a `MetadataFields.Type`
     * keyword that prefixes every parsed field key.
     *
     * @param type the ICE component type keyword used as the key prefix
     * @param fields the Fields entries, keyed by field name
     * @param metadataFields additional MetadataFields entries (besides Type)
     * @returns the raw Component payload
     */
    public static genericComponent(
        type: string,
        fields: Record<string, IceDataGenericFieldInput> = {},
        metadataFields: Record<string, IceDataGenericMetadataFieldInput> = {}
    ): Record<string, unknown> {
        const mappedMetadataFields: Record<string, unknown> = {
            Type: { KeywordValues: [{ Key: type }] }
        };
        for (const metaKey in metadataFields) {
            if (!(metaKey in metadataFields)) {
                continue;
            }
            const metaField = metadataFields[metaKey];
            mappedMetadataFields[metaKey] = {
                Name: metaField.name,
                Values: metaField.values ?? [],
                KeywordValues: metaField.keywordValues ?? [],
                LinkedComponentValues: metaField.linkedComponents ?? []
            };
        }

        const mappedFields: Record<string, unknown> = {};
        for (const fieldKey in fields) {
            if (!(fieldKey in fields)) {
                continue;
            }
            const field = fields[fieldKey];
            mappedFields[fieldKey] = {
                Name: field.name,
                Values: field.values,
                LinkedComponentValues: field.linkedComponents ?? []
            };
        }

        return {
            Schema: { Title: "ICE - Generic Component" },
            MetadataFields: mappedMetadataFields,
            Fields: mappedFields
        };
    }

    /**
     * Builds a generic ICE component with no `MetadataFields.Type` keyword, exercising the
     * "missing type" early-return path.
     *
     * @param fields the Fields entries, keyed by field name
     * @returns the raw Component payload
     */
    public static genericComponentWithoutType(fields: Record<string, IceDataGenericFieldInput> = {}): Record<string, unknown> {
        const mappedFields: Record<string, unknown> = {};
        for (const fieldKey in fields) {
            if (!(fieldKey in fields)) {
                continue;
            }
            const field = fields[fieldKey];
            mappedFields[fieldKey] = {
                Name: field.name,
                Values: field.values,
                LinkedComponentValues: field.linkedComponents ?? []
            };
        }

        return {
            Schema: { Title: "ICE - Generic Component" },
            MetadataFields: {},
            Fields: mappedFields
        };
    }

    /**
     * Wraps a raw Component payload in the component-presentation edge envelope expected by
     * `parseIceDataEdges`.
     *
     * @param component the raw Component payload
     * @param lastPublishDate the edge's publish date, used to pick the latest edge
     * @returns the component-presentation edge
     */
    public static edge(
        component: Record<string, unknown>,
        lastPublishDate?: string
    ): TridionComponentPresentationEdgeResponseModel {
        return TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
            node: {
                component: { lastPublishDate },
                rawContent: { data: { Component: component } }
            }
        });
    }
}
