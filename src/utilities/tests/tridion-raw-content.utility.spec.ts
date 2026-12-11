import { TridionComponentPresentationEdgeResponseModel, TridionComponentPresentationsMockUtility } from "@udx-node/tridion-connector";
import { expect } from "chai";
import { ContentGraphQlLogicModel } from "../../models/logic/content-graph-ql.logic.model";
import { TridionRawContentMockUtility } from "../../test-utilities/mocks/tridion-raw-content.mock.utility";
import { TridionRawContentUtility } from "../tridion-raw-content.utility";

describe("[Utility] TridionRawContentUtility", function() {
    describe("[Method] isTridionRawContentEnvelopeModel", function() {
        context("[Success] Value Has Component Object", function() {
            let response: boolean;
            before(function() {
                response = TridionRawContentUtility.isTridionRawContentEnvelopeModel({
                    Component: { Id: "tcm:1-2-3" }
                });
            });

            it("should have returned true", function() {
                expect(response).to.equal(true);
            });
        });

        context("[Failure] Component Is Undefined", function() {
            let response: boolean;
            before(function() {
                response = TridionRawContentUtility.isTridionRawContentEnvelopeModel({});
            });

            it("should have returned false", function() {
                expect(response).to.equal(false);
            });
        });

        context("[Failure] Component Is Not An Object", function() {
            let response: boolean;
            before(function() {
                response = TridionRawContentUtility.isTridionRawContentEnvelopeModel({
                    Component: "not-an-object"
                });
            });

            it("should have returned false", function() {
                expect(response).to.equal(false);
            });
        });

        context("[Failure] Component Is Null", function() {
            let response: boolean;
            before(function() {
                response = TridionRawContentUtility.isTridionRawContentEnvelopeModel({
                    Component: null
                });
            });

            it("should have returned false", function() {
                expect(response).to.equal(false);
            });
        });

        context("[Failure] Value Is Null", function() {
            let response: boolean;
            before(function() {
                response = TridionRawContentUtility.isTridionRawContentEnvelopeModel(null);
            });

            it("should have returned false", function() {
                expect(response).to.equal(false);
            });
        });
    });

    describe("[Method] pickLatestEdges", function() {
        context("[Success] Edge List Is Undefined", function() {
            let response: TridionComponentPresentationEdgeResponseModel[];

            before(function() {
                response = TridionRawContentUtility.pickLatestEdges(undefined);
            });

            it("should return an empty array", function() {
                expect(response).to.deep.equal([]);
            });
        });

        context("[Success] Edge List Is Empty", function() {
            let response: TridionComponentPresentationEdgeResponseModel[];

            before(function() {
                response = TridionRawContentUtility.pickLatestEdges([]);
            });

            it("should return an empty array", function() {
                expect(response).to.deep.equal([]);
            });
        });

        context("[Success] Picks Newer Publication Data", function() {
            let response: Array<{ node?: { rawContent?: { data?: unknown } } }>;

            before(function() {
                response = TridionRawContentUtility.pickLatestEdges([
                    {
                        node: {
                            component: { lastPublishDate: "2025-01-01T00:00:00.701-04:00" },
                            rawContent: { data: { Component: {
                                Id: "tcm:58-500-16",
                                LastPublishedDate: "2025-01-01T00:00:00.000Z",
                                MetadataFields: { contentId: { Values: ["content-a"] } }
                            } } }
                        }
                    },
                    {
                        node: {
                            component: { lastPublishDate: "2026-01-01T00:00:00.701-04:00" },
                            rawContent: { data: { Component: {
                                Id: "tcm:58-501-16",
                                LastPublishedDate: "2026-01-01T00:00:00.000Z",
                                MetadataFields: { contentId: { Values: ["content-a"] } }
                            } } }
                        }
                    }
                ].map((edge) => TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel(edge)));
            });

            it("should have selected the most recently published edge", function() {
                expect(response[0]?.node?.rawContent?.data).to.deep.equal({
                    Component: {
                        Id: "tcm:58-501-16",
                        LastPublishedDate: "2026-01-01T00:00:00.000Z",
                        MetadataFields: { contentId: { Values: ["content-a"] } }
                    }
                });
            });
        });

        context("[Success] Publication Dates Are Equal", function() {
            let response: Array<{ node?: { rawContent?: { data?: unknown } } }>;

            before(function() {
                response = TridionRawContentUtility.pickLatestEdges([
                    { node: { rawContent: { data: null } } },
                    {
                        node: {
                            component: { lastPublishDate: "2026-01-01T00:00:00.701-04:00" },
                            rawContent: { data: { Component: {
                                Id: "tcm:58-313251",
                                LastPublishedDate: "0001-01-01T00:00:00",
                                MetadataFields: { contentId: { Values: ["content-a"] } }
                            } } }
                        }
                    },
                    {
                        node: {
                            component: { lastPublishDate: "2026-01-01T00:00:00.701-04:00" },
                            rawContent: { data: { Component: {
                                Id: "tcm:58-313253",
                                LastPublishedDate: "0001-01-01T00:00:00",
                                MetadataFields: { contentId: { Values: ["content-a"] } }
                            } } }
                        }
                    },
                    {
                        node: {
                            component: { lastPublishDate: "2026-01-01T00:00:00.701-04:00" },
                            rawContent: { data: { Component: {
                                Id: "tcm:58-313252",
                                LastPublishedDate: "0001-01-01T00:00:00",
                                MetadataFields: { contentId: { Values: ["content-a"] } }
                            } } }
                        }
                    }
                ].map((edge) => TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel(edge)));
            });

            it("should have selected the edge with the highest TCM item ID", function() {
                expect(response[0]?.node?.rawContent?.data).to.deep.equal({
                    Component: {
                        Id: "tcm:58-313253",
                        LastPublishedDate: "0001-01-01T00:00:00",
                        MetadataFields: { contentId: { Values: ["content-a"] } }
                    }
                });
            });
        });

        context("[Success] Multiple Content IDs Are Provided", function() {
            let response: Array<{ node?: { rawContent?: { data?: unknown } } }>;

            before(function() {
                response = TridionRawContentUtility.pickLatestEdges([
                    {
                        node: {
                            component: { lastPublishDate: "2026-01-01T00:00:00.701-04:00" },
                            rawContent: { data: { Component: {
                                Id: "tcm:58-100-16",
                                LastPublishedDate: "2026-01-01T00:00:00.000Z",
                                MetadataFields: { contentId: { Values: ["content-a"] } }
                            } } }
                        }
                    },
                    {
                        node: {
                            component: { lastPublishDate: "2026-02-01T00:00:00.701-04:00" },
                            rawContent: { data: { Component: {
                                Id: "tcm:58-200-16",
                                LastPublishedDate: "2026-02-01T00:00:00.000Z",
                                MetadataFields: { contentId: { Values: ["content-b"] } }
                            } } }
                        }
                    }
                ].map((edge) => TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel(edge)));
            });

            it("should have returned one latest edge for each content ID", function() {
                expect(response).to.have.lengthOf(2);
            });
        });

        context("[Failure] Content Identifier Is Invalid", function() {
            let response: Array<{ node?: { rawContent?: { data?: unknown } } }>;

            before(function() {
                response = TridionRawContentUtility.pickLatestEdges([
                    {
                        node: { rawContent: { data: { Component: {
                            MetadataFields: { contentId: "invalid" }
                        } } } }
                    }
                ].map((edge) => TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel(edge)));
            });

            it("should have skipped the edge", function() {
                expect(response).to.deep.equal([]);
            });
        });

        context("[Success] Last Publish Date Is Missing", function() {
            let response: Array<{ node?: { rawContent?: { data?: unknown } } }>;

            before(function() {
                response = TridionRawContentUtility.pickLatestEdges([
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
                        node: {
                            rawContent: { data: { Component: {
                                Id: "tcm:58-600-16",
                                MetadataFields: { contentId: { Values: ["content-c"] } }
                            } } }
                        }
                    })
                ]);
            });

            it("should have still selected the only edge", function() {
                expect(response).to.have.lengthOf(1);
            });
        });

        context("[Success] Last Publish Date Is An Invalid Date String", function() {
            let response: Array<{ node?: { rawContent?: { data?: unknown } } }>;

            before(function() {
                response = TridionRawContentUtility.pickLatestEdges([
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
                        node: {
                            component: { lastPublishDate: "not-a-date" },
                            rawContent: { data: { Component: {
                                Id: "tcm:58-700-16",
                                MetadataFields: { contentId: { Values: ["content-d"] } }
                            } } }
                        }
                    }),
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
                        node: {
                            component: { lastPublishDate: "2026-01-01T00:00:00.000Z" },
                            rawContent: { data: { Component: {
                                Id: "tcm:58-701-16",
                                MetadataFields: { contentId: { Values: ["content-d"] } }
                            } } }
                        }
                    })
                ]);
            });

            it("should have preferred the edge with the parseable publish date", function() {
                expect(response[0]?.node?.rawContent?.data).to.deep.equal({
                    Component: {
                        Id: "tcm:58-701-16",
                        MetadataFields: { contentId: { Values: ["content-d"] } }
                    }
                });
            });
        });

        context("[Success] Falls Back To Component Id When Metadata Fields Are Missing", function() {
            let response: Array<{ node?: { rawContent?: { data?: unknown } } }>;

            before(function() {
                response = TridionRawContentUtility.pickLatestEdges([
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
                        node: {
                            rawContent: { data: { Component: { Id: "tcm:58-800-16" } } }
                        }
                    })
                ]);
            });

            it("should have grouped the edge under the component's own Id", function() {
                expect(response).to.have.lengthOf(1);
            });
        });

        context("[Success] Falls Back To Component Id When Content Id Value Is Not A String", function() {
            let response: Array<{ node?: { rawContent?: { data?: unknown } } }>;

            before(function() {
                response = TridionRawContentUtility.pickLatestEdges([
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
                        node: {
                            rawContent: { data: { Component: {
                                Id: "tcm:58-900-16",
                                MetadataFields: { contentId: { Values: [42] } }
                            } } }
                        }
                    })
                ]);
            });

            it("should have grouped the edge under the component's own Id", function() {
                expect(response).to.have.lengthOf(1);
            });
        });
    });

    describe("[Method] flatten", function() {
        context("[Success] Flattens Full Envelope With All Field Types", function() {
            let rawContent: unknown;

            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                rawContent = {
                    Component: {
                        Id: "tcm:1-2-16",
                        ResolvedUrl: "/resolved-url",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: {
                            contentId: { Values: ["home-page-1"] }
                        },
                        Fields: {
                            title: { Values: ["Welcome"] },
                            tags: { KeywordValues: [{ Key: "featured" }] },
                            authors: { KeywordValues: [{ Key: "alice" }, { Key: "bob" }] },
                            details: {
                                EmbeddedValues: [
                                    { subTitle: { Values: ["Sub"] } }
                                ]
                            },
                            media: {
                                LinkedComponentValues: [
                                    { Multimedia: { Url: "https://cdn/img.jpg" } }
                                ]
                            },
                            related: {
                                LinkedComponentValues: [
                                    {
                                        Id: "tcm:1-2-17",
                                        Schema: { RootElementName: "Related" },
                                        Fields: { name: { Values: ["Nested"] } }
                                    }
                                ]
                            },
                            plainText: "hello",
                            emptyField: {}
                        }
                    }
                };

                response = TridionRawContentUtility.flatten(rawContent);
            });

            it("should have returned a flattened model with correct data", function() {
                expect(response).to.exist;
                expect(response).to.deep.equal({
                    id: "home-page-1",
                    schema: "HomePage",
                    data: {
                        title: "Welcome",
                        tags: "featured",
                        authors: JSON.stringify(["alice", "bob"]),
                        details: [{ subTitle: "Sub" }],
                        media: "https://cdn/img.jpg",
                        related: [
                            {
                                name: "Nested",
                                schemaRootName: "Related",
                                tcmId: "tcm:1-2-17",
                                ResolvedUrl: ""
                            }
                        ],
                        plainText: "hello",
                        emptyField: undefined,
                        contentId: "home-page-1",
                        schemaRootName: "HomePage",
                        tcmId: "tcm:1-2-16",
                        ResolvedUrl: "/resolved-url"
                    }
                });
            });
        });

        context("[Success] Multiple Multimedia Linked Components Returns Array", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: { contentId: { Values: ["id-1"] } },
                        Fields: {
                            gallery: {
                                LinkedComponentValues: [
                                    { Multimedia: { Url: "https://cdn/a.jpg" } },
                                    { Multimedia: { Url: "https://cdn/b.jpg" } }
                                ]
                            }
                        }
                    }
                }, undefined, true, false);
            });

            it("should have returned the gallery as an array of urls", function() {
                expect(response?.data.gallery).to.deep.equal([
                    "https://cdn/a.jpg",
                    "https://cdn/b.jpg"
                ]);
            });
        });

        context("[Success] Linked Components Are Tcm Ids When ExtendCl Is False", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:58-100-16",
                        Schema: { RootElementName: "MFOModifierGroup" },
                        MetadataFields: { contentId: { Values: ["mfo-met-mod-group-chicken-sand-options"] } },
                        Fields: {
                            ModifierItems: {
                                LinkedComponentValues: [
                                    { Id: "tcm:58-179760", Fields: { Title: { Values: ["Gluten Free Bun"] } } },
                                    { Id: "tcm:58-179761", Fields: { Title: { Values: ["Pretzel Bun"] } } }
                                ]
                            }
                        }
                    }
                }, undefined, true, false);
            });

            it("should have returned ModifierItems as comma-separated tcm ids", function() {
                expect(response?.data.ModifierItems).to.equal("tcm:58-179760,tcm:58-179761");
            });
        });

        context("[Success] Variant Items Are Tcm Ids When ExtendCl Is False", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten(
                    TridionRawContentMockUtility.schemaRawContent("mfo-bonioa-vg-cold-brew", "tcm:58-129975", {
                        VariantItems: {
                            LinkedComponentValues: [
                                { Id: "tcm:58-129972", Fields: { Title: { Values: ["Cinnamon Roll"] } } },
                                { Id: "tcm:58-129973", Fields: { Title: { Values: ["Salted Caramel"] } } },
                                { Id: "tcm:58-129974", Fields: { Title: { Values: ["Vanilla"] } } }
                            ]
                        }
                    }),
                    undefined,
                    true,
                    false
                );
            });

            it("should have returned VariantItems as comma-separated tcm ids", function() {
                expect(response?.data.VariantItems).to.equal("tcm:58-129972,tcm:58-129973,tcm:58-129974");
            });
        });

        context("[Success] Unlisted Link Fields Are Expanded When ExtendCl Is False", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten(
                    TridionRawContentMockUtility.schemaRawContent("gds-global-nav-mega-nav-main", "tcm:58-100-16", {
                        megaMenuItems: {
                            LinkedComponentValues: [
                                { Id: "tcm:58-208909", Fields: { heading: { Values: ["Account"] } } },
                                { Id: "tcm:58-208860", Fields: { heading: { Values: ["Things to Do"] } } }
                            ]
                        }
                    }),
                    undefined,
                    true,
                    false
                );
            });

            it("should have returned expanded linked component content", function() {
                expect(response?.data.megaMenuItems).to.deep.equal([
                    {
                        heading: "Account",
                        schemaRootName: undefined,
                        tcmId: "tcm:58-208909",
                        ResolvedUrl: ""
                    },
                    {
                        heading: "Things to Do",
                        schemaRootName: undefined,
                        tcmId: "tcm:58-208860",
                        ResolvedUrl: ""
                    }
                ]);
            });
        });

        context("[Success] Nested Modifier Items Are Tcm Ids When ExtendCl Is False", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten(
                    TridionRawContentMockUtility.schemaRawContent("menu", "tcm:58-100-16", {
                        modifierGroups: {
                            LinkedComponentValues: [{
                                Id: "tcm:58-200",
                                Fields: {
                                    ModifierItems: {
                                        LinkedComponentValues: [
                                            { Id: "tcm:58-201", Fields: { Title: { Values: ["First"] } } },
                                            { Id: "tcm:58-202", Fields: { Title: { Values: ["Second"] } } }
                                        ]
                                    }
                                }
                            }]
                        }
                    }),
                    undefined,
                    true,
                    false
                );
            });

            it("should expand the group and return its ModifierItems as tcm ids", function() {
                expect(response?.data.modifierGroups).to.deep.equal([{
                    ModifierItems: "tcm:58-201,tcm:58-202",
                    schemaRootName: undefined,
                    tcmId: "tcm:58-200",
                    ResolvedUrl: ""
                }]);
            });
        });

        context("[Success] Multi-Value Field Returns Array", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: { contentId: { Values: ["id-1"] } },
                        Fields: {
                            mfdo_menu_url_params: { Values: ["a", "b"] }
                        }
                    }
                });
            });

            it("should have returned the plain multi-value field as a JSON-stringified array", function() {
                expect(response?.data.mfdo_menu_url_params).to.equal(JSON.stringify(["a", "b"]));
            });
        });

        context("[Success] Single Tag Preserves Its Scalar Shape", function() {
            let response: ContentGraphQlLogicModel | undefined;

            before(function() {
                response = TridionRawContentUtility.flatten(
                    TridionRawContentMockUtility.schemaRawContent("tagged-content", "tcm:58-100-16", {
                        tags: { Values: ["family"] }
                    })
                );
            });

            it("should return the single tag without JSON array encoding", function() {
                expect(response?.data.tags).to.equal("family");
            });
        });

        context("[Success] Single Attraction POI Preserves Its Scalar Shape", function() {
            let response: ContentGraphQlLogicModel | undefined;

            before(function() {
                response = TridionRawContentUtility.flatten(
                    TridionRawContentMockUtility.schemaRawContent("attraction-content", "tcm:58-100-16", {
                        attractionpois: { Values: ["attraction-123"] }
                    })
                );
            });

            it("should return the single attraction POI without JSON array encoding", function() {
                expect(response?.data.attractionpois).to.equal("attraction-123");
            });
        });

        context("[Success] Empty Tags Return A JSON Encoded Empty Array", function() {
            let response: ContentGraphQlLogicModel | undefined;

            before(function() {
                response = TridionRawContentUtility.flatten(
                    TridionRawContentMockUtility.schemaRawContent("untagged-content", "tcm:58-100-16", {
                        tags: { Values: [] }
                    })
                );
            });

            it("should preserve an empty tag array", function() {
                expect(response?.data.tags).to.equal("[]");
            });
        });

        context("[Success] Multi-Value Plain Field Returns JSON Stringified Array", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: { contentId: { Values: ["id-1"] } },
                        Fields: {
                            tags: { Values: ["a", "b"] }
                        }
                    }
                });
            });

            it("should have returned the plain multi-value field as a JSON-stringified array", function() {
                expect(response?.data.tags).to.equal(JSON.stringify(["a", "b"]));
            });
        });

        context("[Success] Multi-Value Keyword Field (Default) Returns JSON Stringified Keys", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: { contentId: { Values: ["id-1"] } },
                        Fields: {
                            accessibility_options: {
                                Values: ["Accessible in Standard Wheelchair", "Service Animal"],
                                KeywordValues: [
                                    { Key: "accessible-in-wheelchair", Description: "Accessible in Standard Wheelchair" },
                                    { Key: "service-animal", Description: "Service Animal" }
                                ]
                            }
                        }
                    }
                });
            });

            it("should have returned the keyword Keys as a JSON-stringified array by default", function() {
                expect(response?.data.accessibility_options).to.equal(
                    JSON.stringify(["accessible-in-wheelchair", "service-animal"])
                );
            });
        });

        context("[Success] categories Keyword Field Returns Name/Value Object Array", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: { contentId: { Values: ["id-1"] } },
                        Fields: {
                            categories: {
                                Values: ["Character Dining", "Fine Dining"],
                                KeywordValues: [
                                    { Key: "character-dining", Description: "Character Dining" },
                                    { Key: "fine-dining", Description: "Fine Dining" }
                                ]
                            }
                        }
                    }
                });
            });

            it("should have returned categories as a [{name,value}] object array", function() {
                expect(response?.data.categories).to.deep.equal([
                    { name: "character-dining", value: "Character Dining" },
                    { name: "fine-dining", value: "Fine Dining" }
                ]);
            });
        });

        context("[Success] categories Keyword Field Uses Description When Values Missing", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: { contentId: { Values: ["id-1"] } },
                        Fields: {
                            categories: {
                                KeywordValues: [
                                    { Key: "a-key", Description: "A Display" },
                                    { Key: "b-key", Description: "B Display" }
                                ]
                            }
                        }
                    }
                });
            });

            it("should have fallen back to the keyword Description for the value field", function() {
                expect(response?.data.categories).to.deep.equal([
                    { name: "a-key", value: "A Display" },
                    { name: "b-key", value: "B Display" }
                ]);
            });
        });

        context("[Success] Category Has No Valid Display Text", function() {
            let response: ContentGraphQlLogicModel | undefined;

            before(function() {
                response = TridionRawContentUtility.flatten(
                    TridionRawContentMockUtility.schemaRawContent("category-content", "tcm:58-100-16", {
                        categories: {
                            Values: [42],
                            KeywordValues: [{ Key: "family" }]
                        }
                    })
                );
            });

            it("should retain the category key without inventing display text", function() {
                expect(response?.data.categories).to.deep.equal([{ name: "family", value: undefined }]);
            });
        });

        context("[Success] image_kind Keyword Field Returns Comma-Joined Keys", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: { contentId: { Values: ["id-1"] } },
                        Fields: {
                            image_kind: {
                                KeywordValues: [
                                    { Key: "filterListImage" },
                                    { Key: "heroImage" },
                                    { Key: "iconImage" }
                                ]
                            }
                        }
                    }
                });
            });

            it("should have returned the image_kind keys as a comma-joined string", function() {
                expect(response?.data.image_kind).to.equal("filterListImage,heroImage,iconImage");
            });
        });

        context("[Success] Single-Value String Field Strips Xhtml Xmlns", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: { contentId: { Values: ["id-1"] } },
                        Fields: {
                            richtext: {
                                Values: [
                                    "<p xmlns=\"http://www.w3.org/1999/xhtml\">hello</p>"
                                ]
                            }
                        }
                    }
                });
            });

            it("should have stripped the xhtml xmlns attribute from the decoded value", function() {
                expect(response?.data.richtext).to.equal("<p  >hello</p>");
            });
        });

        context("[Success] Normalizes Xhtml Rich Text Markers In A Single-Value Field", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: { contentId: { Values: ["id-1"] } },
                        Fields: {
                            Description: {
                                Values: ["<span xmlns=\"http://www.w3.org/1999/xhtml\">Fast &amp; Furious</span>"]
                            }
                        }
                    }
                });
            });

            it("should have stripped the xmlns declaration and decoded the entity", function() {
                expect(response?.data.Description).to.equal("<span  >Fast & Furious</span>");
            });
        });

        context("[Success] Preserves Markup Entities In Nested GraphQl Rich Text", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten(
                    {
                        Component: {
                            Id: "tcm:1-2-16",
                            Schema: { RootElementName: "StayAndSavePackage" },
                            MetadataFields: { contentId: { Values: ["H06"] } },
                            Fields: {
                                package: {
                                    EmbeddedValues: [{
                                        long_description: {
                                            Values: [
                                                "\\u003Cspan\\u003EUse &quot;Bitstream Vera Sans Mono&quot; &amp; save" +
                                                    "&lt;p&gt;This paragraph&lt;/p&gt;\\u003C/span\\u003E"
                                            ]
                                        }
                                    }]
                                }
                            }
                        }
                    },
                    undefined,
                    true,
                    true,
                    true
                );
            });

            it("should have preserved quot, lt, and gt entities", function() {
                expect(response?.data.package).to.deep.equal([{
                    long_description: "<span>Use &quot;Bitstream Vera Sans Mono&quot; & save" +
                        "&lt;p&gt;This paragraph&lt;/p&gt;</span>"
                }]);
            });
        });

        context("[Success] Plain String Field Without Markers Is Returned Byte-For-Byte Unchanged", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: { contentId: { Values: ["id-1"] } },
                        Fields: {
                            title: { Values: ["Universal Orlando Resort"] }
                        }
                    }
                });
            });

            it("should have returned the value unchanged", function() {
                expect(response?.data.title).to.equal("Universal Orlando Resort");
            });
        });

        context("[Success] Normalizes Each Entry Of A Multi-Value Field Independently", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: { contentId: { Values: ["id-1"] } },
                        Fields: {
                            descriptions: {
                                Values: [
                                    "<sup xmlns=\"http://www.w3.org/1999/xhtml\">\u2122</sup>",
                                    "plain value"
                                ]
                            }
                        }
                    }
                });
            });

            it("should have normalized only the entry that needed it, returning the mapped array", function() {
                expect(response?.data.descriptions).to.deep.equal("<sup  >\u2122</sup>,plain value");
            });
        });

        context("[Success] Null Field Passes Through As Null", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: { contentId: { Values: ["id-1"] } },
                        Fields: {
                            nullableField: null
                        }
                    }
                });
            });

            it("should have preserved the null field value", function() {
                expect(response?.data.nullableField).to.be.null;
            });
        });

        context("[Failure] Envelope Has No Component", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({});
            });

            it("should have returned undefined", function() {
                expect(response).to.not.exist;
            });
        });

        context("[Failure] Component Missing Schema Root Name", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        MetadataFields: { contentId: { Values: ["id-1"] } }
                    }
                });
            });

            it("should have returned undefined", function() {
                expect(response).to.not.exist;
            });
        });

        context("[Failure] Component Missing Metadata Fields", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" }
                    }
                });
            });

            it("should have returned undefined", function() {
                expect(response).to.not.exist;
            });
        });

        context("[Failure] Metadata Content Id Field Is Not A String", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: { contentId: 1543987 }
                    }
                });
            });

            it("should have returned undefined", function() {
                expect(response).to.not.exist;
            });
        });

        context("[Failure] Metadata Content Id First Value Is Not A String", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: { contentId: { Values: [42] } }
                    }
                });
            });

            it("should have returned undefined", function() {
                expect(response).to.not.exist;
            });
        });

        context("[Success] Uses Resolved Url Lookup When Mapped Value Is Present", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten(
                    {
                        Component: {
                            Id: "tcm:1-2-16",
                            ResolvedUrl: "/fallback-resolved-url",
                            Schema: { RootElementName: "HomePage" },
                            MetadataFields: {
                                contentId: { Values: ["home-page-1"] }
                            },
                            Fields: {}
                        }
                    },
                    { "tcm:1-2-16": "/lookup-resolved-url" }
                );
            });

            it("should have preferred the lookup resolved url over the component's own resolved url", function() {
                expect(response?.data.ResolvedUrl).to.equal("/lookup-resolved-url");
            });
        });

        context("[Success] Falls Back To Component Resolved Url When Lookup Mapped Value Is Empty", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten(
                    {
                        Component: {
                            Id: "tcm:1-2-16",
                            ResolvedUrl: "/fallback-resolved-url",
                            Schema: { RootElementName: "HomePage" },
                            MetadataFields: {
                                contentId: { Values: ["home-page-1"] }
                            },
                            Fields: {}
                        }
                    },
                    { "tcm:1-2-16": "" }
                );
            });

            it("should have fallen back to the component's own resolved url", function() {
                expect(response?.data.ResolvedUrl).to.equal("/fallback-resolved-url");
            });
        });

        context("[Success] componentTemplate Field Returns Shaped Object With Name Key And Meta", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: {
                            contentId: { Values: ["home-page-1"] }
                        },
                        Fields: {
                            componentTemplate: {
                                Values: ["Hero Template"],
                                KeywordValues: [{
                                    Key: "gds-container",
                                    MetadataFields: {
                                        schema: {
                                            Values: ["GdsContainerData"]
                                        }
                                    }
                                }]
                            }
                        }
                    }
                });
            });

            it("should have returned the shaped { name, key, Meta } object instead of a flat key string", function() {
                expect(response?.data.componentTemplate).to.deep.equal({
                    name: "Hero Template",
                    key: "gds-container",
                    Meta: {
                        schema: "GdsContainerData"
                    }
                });
            });
        });

        context("[Success] componentTemplate Field Without Values Or MetadataFields Returns Undefined Name And Empty Meta", function() {
            let response: ContentGraphQlLogicModel | undefined;
            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "HomePage" },
                        MetadataFields: {
                            contentId: { Values: ["home-page-1"] }
                        },
                        Fields: {
                            componentTemplate: {
                                KeywordValues: [{ Key: "gds-container" }]
                            }
                        }
                    }
                });
            });

            it("should have returned an undefined name and an empty Meta object", function() {
                expect(response?.data.componentTemplate).to.deep.equal({
                    name: undefined,
                    key: "gds-container",
                    Meta: {}
                });
            });
        });

        context("[Success] upsell_product_ids Field Returns Comma-Joined Values", function() {
            let response: ContentGraphQlLogicModel | undefined;

            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "MFDOUpsellConfig" },
                        MetadataFields: {
                            contentId: { Values: ["mfdo-upsell-config"] }
                        },
                        Fields: {
                            upsell_product_ids: {
                                Values: [
                                    "mfo-bd-dd-milkshakes",
                                    "mfo-bd-dd-freestyle-cup",
                                    "4434880",
                                    "4341997",
                                    "4200858"
                                ]
                            }
                        }
                    }
                });
            });

            it("should have returned the upsell_product_ids values as a comma-joined string", function() {
                expect(response?.data.upsell_product_ids).to.equal(
                    "mfo-bd-dd-milkshakes,mfo-bd-dd-freestyle-cup,4434880,4341997,4200858"
                );
            });
        });

        context("[Success] Multimedia Alt Fields Return Additional Alt Fields From Linked Component Metadata", function() {
            let response: ContentGraphQlLogicModel | undefined;

            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "ICEProductTypeHeader" },
                        MetadataFields: { contentId: { Values: ["id-1"] } },
                        Fields: {
                            CartLogo: {
                                Values: ["tcm:58-34007"],
                                LinkedComponentValues: [
                                    {
                                        Multimedia: { Url: "https://cdn/cart-logo.jpg" },
                                        MetadataFields: {
                                            alt: { Values: ["Fast &amp; Furious logo"] }
                                        }
                                    }
                                ]
                            },
                            HeaderLogo: {
                                Values: ["tcm:58-34008"],
                                LinkedComponentValues: [
                                    {
                                        Multimedia: { Url: "https://cdn/header-logo.jpg" },
                                        MetadataFields: {
                                            alt: { Values: ["Fast &amp; Furious logo"] }
                                        }
                                    }
                                ]
                            },
                            TypeHeaderLineLogo: {
                                Values: ["tcm:58-34009"],
                                LinkedComponentValues: [
                                    {
                                        Multimedia: { Url: "https://cdn/type-header-line-logo.jpg" },
                                        MetadataFields: {
                                            alt: { Values: ["Fast &amp; Furious logo"] }
                                        }
                                    }
                                ]
                            },
                            Media: {
                                Values: ["tcm:58-34010"],
                                LinkedComponentValues: [
                                    {
                                        Multimedia: { Url: "https://cdn/media.jpg" },
                                        MetadataFields: {
                                            alt: { Values: ["Fast &amp; Furious logo"] }
                                        }
                                    }
                                ]
                            },
                            iconImage: {
                                Values: ["tcm:58-34011"],
                                LinkedComponentValues: [
                                    {
                                        Multimedia: { Url: "https://cdn/icon-image.jpg" },
                                        MetadataFields: {
                                            alt: { Values: ["Fast &amp; Furious logo"] }
                                        }
                                    }
                                ]
                            }
                        }
                    }
                });
            });

            it("should have decoded the entity in each Alt field", function() {
                expect(response?.data.CartLogoAlt).to.equal("Fast & Furious logo");
                expect(response?.data.HeaderLogoAlt).to.equal("Fast & Furious logo");
                expect(response?.data.TypeHeaderLineLogoAlt).to.equal("Fast & Furious logo");
                expect(response?.data.MediaAlt).to.equal("Fast & Furious logo");
                expect(response?.data.iconImageAlt).to.equal("Fast & Furious logo");
            });
        });

        context("[Success] Multimedia Metadata Has Missing Or Invalid Alt Text", function() {
            let response: ContentGraphQlLogicModel | undefined;

            before(function() {
                response = TridionRawContentUtility.flatten(
                    TridionRawContentMockUtility.schemaRawContent("image-content", "tcm:58-100-16", {
                        CartLogo: {
                            LinkedComponentValues: [{
                                Multimedia: { Url: "https://cdn/cart-logo.jpg" },
                                MetadataFields: {}
                            }]
                        },
                        HeaderLogo: {
                            LinkedComponentValues: [{
                                Multimedia: { Url: "https://cdn/header-logo.jpg" },
                                MetadataFields: { alt: { Values: [123] } }
                            }]
                        },
                        Media: {
                            LinkedComponentValues: [{
                                Multimedia: { Url: "https://cdn/media.jpg" },
                                MetadataFields: { alt: { Values: [] } }
                            }]
                        }
                    })
                );
            });

            it("should omit alt text when the metadata has no alt field", function() {
                expect(response?.data).to.not.have.property("CartLogoAlt");
            });

            it("should omit non-string alt text", function() {
                expect(response?.data).to.not.have.property("HeaderLogoAlt");
            });

            it("should omit alt text when its values are empty", function() {
                expect(response?.data).to.not.have.property("MediaAlt");
            });
        });

        context("[Success] Multimedia Fields Without Linked Metadata Alt Omit Their Alt Fields", function() {
            let response: ContentGraphQlLogicModel | undefined;

            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "ICEProductTypeHeader" },
                        MetadataFields: { contentId: { Values: ["id-1"] } },
                        Fields: {
                            CartLogo: {
                                Values: ["tcm:58-34007"],
                                LinkedComponentValues: [
                                    { Multimedia: { Url: "https://cdn/cart-logo.jpg" } }
                                ]
                            },
                            HeaderLogo: {
                                Values: ["tcm:58-34008"],
                                LinkedComponentValues: [
                                    { Multimedia: { Url: "https://cdn/header-logo.jpg" } }
                                ]
                            },
                            TypeHeaderLineLogo: {
                                Values: ["tcm:58-34009"],
                                LinkedComponentValues: [
                                    { Multimedia: { Url: "https://cdn/type-header-line-logo.jpg" } }
                                ]
                            },
                            Media: {
                                Values: ["tcm:58-34010"],
                                LinkedComponentValues: [
                                    { Multimedia: { Url: "https://cdn/media.jpg" } }
                                ]
                            },
                            iconImage: {
                                Values: ["tcm:58-34011"],
                                LinkedComponentValues: [
                                    { Multimedia: { Url: "https://cdn/icon-image.jpg" } }
                                ]
                            }
                        }
                    }
                });
            });

            it("should not have added the Alt fields", function() {
                expect(response?.data.CartLogo).to.equal("https://cdn/cart-logo.jpg");
                expect(response?.data.HeaderLogo).to.equal("https://cdn/header-logo.jpg");
                expect(response?.data.TypeHeaderLineLogo).to.equal("https://cdn/type-header-line-logo.jpg");
                expect(response?.data.Media).to.equal("https://cdn/media.jpg");
                expect(response?.data.iconImage).to.equal("https://cdn/icon-image.jpg");
                expect(response?.data).to.not.have.property("CartLogoAlt");
                expect(response?.data).to.not.have.property("HeaderLogoAlt");
                expect(response?.data).to.not.have.property("TypeHeaderLineLogoAlt");
                expect(response?.data).to.not.have.property("MediaAlt");
                expect(response?.data).to.not.have.property("iconImageAlt");
            });
        });

        context("[Success] Multimedia Fields Extract ResolvedUrl From Array", function() {
            let response: ContentGraphQlLogicModel | undefined;

            before(function() {
                response = TridionRawContentUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Schema: { RootElementName: "Product" },
                        MetadataFields: { contentId: { Values: ["product-123"] } },
                        Fields: {
                            Image: {
                                LinkedComponentValues: [
                                    {
                                        Id: "tcm:58-34012",
                                        ResolvedUrl: "https://cdn/product-image.jpg",
                                        Fields: {}
                                    }
                                ]
                            }
                        }
                    }
                });
            });

            it("should extract ResolvedUrl as string from multimedia field", function() {
                expect(response?.data.Image).to.equal("https://cdn/product-image.jpg");
                expect(typeof response?.data.Image).to.equal("string");
            });
        });
    });
});
