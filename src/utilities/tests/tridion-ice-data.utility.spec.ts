import { TridionComponentPresentationsMockUtility } from "@udx-node/tridion-connector";
import { expect } from "chai";
import { ContentNotFoundError } from "../../errors";
import { TridionIceDataMockUtility } from "../../test-utilities/mocks/tridion-ice-data.mock.utility";
import { TridionIceDataUtility } from "../tridion-ice-data.utility";

describe("[Utility] TridionIceDataUtility", function() {
    describe("[Method] parseIceDataEdges", function() {
        context("[Success] it parses all regular data", function() {
            let response: Record<string, string>;

            before(function() {
                const edge = TridionIceDataMockUtility.edge(
                    TridionIceDataMockUtility.resourceListComponent([
                        { key: "heroTitle", values: ["Welcome to Universal"] }
                    ]),
                    "2026-01-01T00:00:00.701-04:00"
                );
                response = TridionIceDataUtility.parseIceDataEdges([edge]);
            });

            it("should have parsed the plain field value", function() {
                expect(response.heroTitle).to.equal("Welcome to Universal");
            });

            it("should have set LastPublishedAt from the edge's publish date", function() {
                expect(response.LastPublishedAt).to.equal("2026-01-01T00:00:00-04:00");
            });
        });

        context("[Success] it parses data and adds tcm id resolution", function() {
            let response: Record<string, string>;

            before(function() {
                const edge = TridionIceDataMockUtility.edge(
                    TridionIceDataMockUtility.resourceListComponent([
                        {
                            key: "heroImage",
                            values: ["tcm:58-100-16"],
                            linkedComponents: [
                                {
                                    Id: "tcm:58-100-16",
                                    Multimedia: { Url: "https://cdn/hero.jpg" },
                                    MetadataFields: { alt: { Values: ["Hero Alt"] } }
                                }
                            ]
                        }
                    ])
                );
                response = TridionIceDataUtility.parseIceDataEdges([edge]);
            });

            it("should have resolved the linked component's multimedia url", function() {
                expect(response.heroImage).to.equal("https://cdn/hero.jpg");
            });

            it("should have resolved the linked component's alt text", function() {
                expect(response.heroImageAlt).to.equal("Hero Alt");
            });
        });

        context("[Success] it parses multiple tcm id values and adds the alt array", function() {
            let response: Record<string, string>;

            before(function() {
                const edge = TridionIceDataMockUtility.edge(
                    TridionIceDataMockUtility.resourceListComponent([
                        {
                            key: "gallery",
                            values: ["tcm:58-200-16", "tcm:58-201-16"],
                            linkedComponents: [
                                {
                                    Id: "tcm:58-200-16",
                                    Multimedia: { Url: "https://cdn/g1.jpg" },
                                    MetadataFields: { alt: { Values: ["Alt1"] } }
                                },
                                {
                                    Id: "tcm:58-201-16",
                                    Multimedia: { Url: "https://cdn/g2.jpg" },
                                    MetadataFields: {}
                                }
                            ]
                        }
                    ])
                );
                response = TridionIceDataUtility.parseIceDataEdges([edge]);
            });

            it("should have returned the multi-value field as a JSON-stringified array", function() {
                expect(response.gallery).to.equal(JSON.stringify(["https://cdn/g1.jpg", "https://cdn/g2.jpg"]));
            });

            it("should have returned the single resolved alt value unwrapped", function() {
                expect(response.galleryAlt).to.equal("Alt1");
            });
        });

        context("[Success] it skips a resource list embed whose linked value is unresolved", function() {
            let response: Record<string, string>;

            before(function() {
                const edge = TridionIceDataMockUtility.edge(
                    TridionIceDataMockUtility.resourceListComponent([
                        { key: "heroImage", values: ["tcm:58-999-16"], linkedComponents: [] }
                    ])
                );
                response = TridionIceDataUtility.parseIceDataEdges([edge]);
            });

            it("should have resolved to an empty value since the linked component was not found", function() {
                expect(response.heroImage).to.equal("[]");
            });

            it("should not have added an alt field", function() {
                expect(response).to.not.have.property("heroImageAlt");
            });
        });

        context("[Success] it skips an edge with no node and continues to the next", function() {
            let response: Record<string, string>;

            before(function() {
                const validEdge = TridionIceDataMockUtility.edge(
                    TridionIceDataMockUtility.resourceListComponent([
                        { key: "heroTitle", values: ["Welcome"] }
                    ])
                );
                const nodelessEdge = TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel();
                response = TridionIceDataUtility.parseIceDataEdges([nodelessEdge, validEdge]);
            });

            it("should still have parsed the valid edge", function() {
                expect(response.heroTitle).to.equal("Welcome");
            });
        });

        context("[Failure] it treats a null component as neither a resource list nor a generic component", function() {
            let errorResponse: unknown;

            before(function() {
                try {
                    const edge = TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
                        node: { rawContent: { data: { Component: null } } }
                    });
                    TridionIceDataUtility.parseIceDataEdges([edge]);
                } catch (error) {
                    errorResponse = error;
                }
            });

            it("should have thrown a content not found error", function() {
                expect(errorResponse).to.be.instanceof(ContentNotFoundError);
            });
        });

        context("[Success] it parses a generic component's plain field", function() {
            let response: Record<string, string>;

            before(function() {
                const edge = TridionIceDataMockUtility.edge(
                    TridionIceDataMockUtility.genericComponent("promo", {
                        title: { name: "Title", values: ["Save 20%"] }
                    })
                );
                response = TridionIceDataUtility.parseIceDataEdges([edge]);
            });

            it("should have prefixed the field key with the component type", function() {
                expect(response.promoTitle).to.equal("Save 20%");
            });
        });

        context("[Success] it parses a generic component's linked field and resolves its alt", function() {
            let response: Record<string, string>;

            before(function() {
                const edge = TridionIceDataMockUtility.edge(
                    TridionIceDataMockUtility.genericComponent("promo", {
                        logo: {
                            name: "Logo",
                            values: ["tcm:58-300-16"],
                            linkedComponents: [
                                {
                                    Id: "tcm:58-300-16",
                                    Multimedia: { Url: "https://cdn/logo.jpg" },
                                    MetadataFields: { alt: { Values: ["Logo Alt"] } }
                                }
                            ]
                        }
                    })
                );
                response = TridionIceDataUtility.parseIceDataEdges([edge]);
            });

            it("should have resolved the linked component's multimedia url", function() {
                expect(response.promoLogo).to.equal("https://cdn/logo.jpg");
            });

            it("should have resolved the linked component's alt text", function() {
                expect(response.promoLogoAlt).to.equal("Logo Alt");
            });
        });

        context("[Success] it skips a generic component field whose linked value is unresolved", function() {
            let response: Record<string, string>;

            before(function() {
                const edge = TridionIceDataMockUtility.edge(
                    TridionIceDataMockUtility.genericComponent("promo", {
                        logo: { name: "Logo", values: ["tcm:58-999-16"], linkedComponents: [] },
                        title: { name: "Title", values: ["Save 20%"] }
                    })
                );
                response = TridionIceDataUtility.parseIceDataEdges([edge]);
            });

            it("should have skipped the unresolved linked field", function() {
                expect(response).to.not.have.property("promoLogo");
            });

            it("should still have parsed the other field", function() {
                expect(response.promoTitle).to.equal("Save 20%");
            });
        });

        context("[Success] it parses generic component metadata fields by precedence", function() {
            let response: Record<string, string>;

            before(function() {
                const edge = TridionIceDataMockUtility.edge(
                    TridionIceDataMockUtility.genericComponent("promo", {}, {
                        linkedMeta: {
                            name: "LinkedMeta",
                            linkedComponents: [{ Multimedia: { Url: "https://cdn/meta-logo.jpg" } }]
                        },
                        keywordMeta: {
                            name: "KeywordMeta",
                            keywordValues: [{ Key: "keyword-value" }]
                        },
                        plainMeta: {
                            name: "PlainMeta",
                            values: ["plain-value"]
                        }
                    })
                );
                response = TridionIceDataUtility.parseIceDataEdges([edge]);
            });

            it("should have preferred the linked component's multimedia url", function() {
                expect(response.promoLinkedMeta).to.equal("https://cdn/meta-logo.jpg");
            });

            it("should have used the keyword key when no linked component is present", function() {
                expect(response.promoKeywordMeta).to.equal("keyword-value");
            });

            it("should have fallen back to the plain value", function() {
                expect(response.promoPlainMeta).to.equal("plain-value");
            });
        });

        context("[Success] it skips a falsy generic component metadata field", function() {
            let response: Record<string, string>;

            before(function() {
                const component = TridionIceDataMockUtility.genericComponent("promo", {
                    title: { name: "Title", values: ["Save 20%"] }
                });
                (component.MetadataFields as Record<string, unknown>).emptyMeta = undefined;
                response = TridionIceDataUtility.parseIceDataEdges([TridionIceDataMockUtility.edge(component)]);
            });

            it("should not have added a field for the falsy metadata entry", function() {
                expect(response).to.not.have.property("promoundefined");
            });

            it("should still have parsed the other field", function() {
                expect(response.promoTitle).to.equal("Save 20%");
            });
        });

        context("[Success] it treats a generic component with no type keyword as contributing no data", function() {
            let response: Record<string, string>;

            before(function() {
                const typelessEdge = TridionIceDataMockUtility.edge(
                    TridionIceDataMockUtility.genericComponentWithoutType({
                        title: { name: "Title", values: ["Ignored"] }
                    })
                );
                const validEdge = TridionIceDataMockUtility.edge(
                    TridionIceDataMockUtility.resourceListComponent([
                        { key: "heroTitle", values: ["Welcome"] }
                    ])
                );
                response = TridionIceDataUtility.parseIceDataEdges([typelessEdge, validEdge]);
            });

            it("should not have parsed any field from the typeless component", function() {
                expect(response).to.not.have.property("undefinedTitle");
            });

            it("should still have parsed the valid edge", function() {
                expect(response.heroTitle).to.equal("Welcome");
            });
        });

        context("[Failure] it throws an error on empty data", function() {
            let response: Record<string, string>;

            let errorResponse: unknown;

            before(function() {
                try {
                    const parsingData = TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
                        node: {
                            rawContent: {
                                data: {

                                }
                            }
                        }
                    });
                    response = TridionIceDataUtility.parseIceDataEdges([parsingData]);
                } catch (error) {
                    errorResponse = error;
                }
            });

            it("should not have a response value", function() {
                expect(response).to.not.exist;
            });

            it("should have a error thrown", function() {
                expect(errorResponse).to.be.instanceof(ContentNotFoundError);
            });
        });

        context("[Failure] it throws an error on and invalid schema value", function() {
            let response: Record<string, string>;

            let errorResponse: unknown;

            before(function() {
                try {
                    const parsingData = TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
                        node: {
                            rawContent: {
                                data: {
                                    Component: {
                                        Schema: null
                                    }
                                }
                            }
                        }
                    });
                    response = TridionIceDataUtility.parseIceDataEdges([parsingData]);
                } catch (error) {
                    errorResponse = error;
                }
            });

            it("should not have a response value", function() {
                expect(response).to.not.exist;
            });

            it("should have a error thrown", function() {
                expect(errorResponse).to.be.instanceof(ContentNotFoundError);
            });
        });

        context("[Failure] it throws an error on and invalid schema title", function() {
            let response: Record<string, string>;

            let errorResponse: unknown;

            before(function() {
                try {
                    const parsingData = TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
                        node: {
                            rawContent: {
                                data: {
                                    Component: {
                                        Schema: {
                                            Title: "ICEResourceList"
                                        }
                                    }
                                }
                            }
                        }
                    });
                    response = TridionIceDataUtility.parseIceDataEdges([parsingData]);
                } catch (error) {
                    errorResponse = error;
                }
            });

            it("should not have a response value", function() {
                expect(response).to.not.exist;
            });

            it("should have a error thrown", function() {
                expect(errorResponse).to.be.instanceof(ContentNotFoundError);
            });
        });
    });
});
