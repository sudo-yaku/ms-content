/**
 * Raw Tridion GraphQL `rawContent.data` fixtures used to exercise the full flatten ->
 * `ContentLogicModel` transform pipeline in content-crud specs.
 */
export class TridionRawContentMockUtility {
    /**
     * A schema-flattened component fixture with configurable id, tcmId, and fields.
     *
     * @param contentId the MetadataFields.contentId value
     * @param tcmId the Component.Id value
     * @param fields the Component.Fields value
     * @returns the raw rawContent.data payload
     */
    public static schemaRawContent(
        contentId = "news-content",
        tcmId = "tcm:58-100-16",
        fields: Record<string, unknown> = {
            title: { Values: ["News Title"] },
            priority: { Values: ["1"] }
        }
    ): Record<string, unknown> {
        return {
            Component: {
                Id: tcmId,
                Schema: { RootElementName: "UPR - News" },
                Fields: fields,
                MetadataFields: { contentId: { Values: [contentId] } }
            }
        };
    }

    /**
     * Mirrors the real megaMenuItems[].megaSectionItem[].subSectionMenu[].link[].Component[].TwitterCard[].Description
     * nesting depth (EmbeddedValues for embedded schema fields, LinkedComponentValues for linked components)
     * documented in payload-diff.md, to prove the xmlns/entity normalization survives the full flatten ->
     * ContentLogicModel transform pipeline, not just the isolated TridionRawContentUtility unit.
     *
     * @param description the deeply-nested TwitterCard Description value
     * @returns the raw rawContent.data payload
     */
    public static megaNavRawContent(description: string): Record<string, unknown> {
        return {
            Component: {
                Id: "tcm:58-100-16",
                Schema: { RootElementName: "GDSMegaNavmain" },
                MetadataFields: { contentId: { Values: ["mega-nav-main"] } },
                Fields: {
                    megaMenuItems: {
                        EmbeddedValues: [
                            {
                                megaSectionItem: {
                                    EmbeddedValues: [
                                        {
                                            subSectionMenu: {
                                                EmbeddedValues: [
                                                    {
                                                        link: {
                                                            LinkedComponentValues: [
                                                                {
                                                                    Id: "tcm:58-200-16",
                                                                    Schema: { RootElementName: "Link" },
                                                                    Fields: {
                                                                        Component: {
                                                                            LinkedComponentValues: [
                                                                                {
                                                                                    Id: "tcm:58-201-16",
                                                                                    Schema: { RootElementName: "Page" },
                                                                                    Fields: {
                                                                                        TwitterCard: {
                                                                                            EmbeddedValues: [
                                                                                                {
                                                                                                    Description: {
                                                                                                        Values: [description]
                                                                                                    }
                                                                                                }
                                                                                            ]
                                                                                        }
                                                                                    }
                                                                                }
                                                                            ]
                                                                        }
                                                                    }
                                                                }
                                                            ]
                                                        }
                                                    }
                                                ]
                                            }
                                        }
                                    ]
                                }
                            }
                        ]
                    }
                }
            }
        };
    }
}
