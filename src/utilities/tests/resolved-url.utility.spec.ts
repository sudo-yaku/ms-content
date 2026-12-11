import {
    TridionComponentLinkMockUtility,
    TridionComponentLinkQueryResponseModel,
    TridionComponentPresentationEdgeResponseModel,
    TridionComponentPresentationsMockUtility
} from "@udx-node/tridion-connector";
import { expect } from "chai";
import { ResolvedUrlLookupLogicModel } from "../../models/logic/resolved-url-lookup.logic.model";
import { ResolvedUrlUtility } from "../resolved-url.utility";

describe("[Utility] ResolvedUrlUtility", function() {
    describe("[Method] collectItemIdToTcmId", function() {
        context("[Success] Collects Tcm Ids From Component Edges", function() {
            let edges: TridionComponentPresentationEdgeResponseModel[];

            let response: ResolvedUrlLookupLogicModel;
            before(function() {
                edges = [
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
                        node: {
                            rawContent: {
                                data: {
                                    Component: {
                                        Id: "tcm:1-2-16",
                                        Fields: {
                                            related: {
                                                LinkedComponentValues: [
                                                    { Id: "tcm:1-3-16" }
                                                ]
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    })
                ];

                response = ResolvedUrlUtility.collectItemIdToTcmId(edges);
            });

            it("should have collected all nested tcm ids keyed by item id", function() {
                expect(response).to.deep.equal({
                    2: "tcm:1-2-16",
                    3: "tcm:1-3-16"
                });
            });
        });

        context("[Success] Collects Tcm Ids From Array Values", function() {
            let edges: TridionComponentPresentationEdgeResponseModel[];

            let response: ResolvedUrlLookupLogicModel;
            before(function() {
                edges = [
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
                        node: {
                            rawContent: {
                                data: [
                                    { Id: "tcm:1-5-16" },
                                    { Id: "tcm:1-6-16" }
                                ]
                            }
                        }
                    })
                ];

                response = ResolvedUrlUtility.collectItemIdToTcmId(edges);
            });

            it("should have collected the tcm ids from the array entries", function() {
                expect(response).to.deep.equal({
                    5: "tcm:1-5-16",
                    6: "tcm:1-6-16"
                });
            });
        });

        context("[Failure] Tcm Id Format Is Invalid Or Data Is Primitive", function() {
            let edges: TridionComponentPresentationEdgeResponseModel[];

            let response: ResolvedUrlLookupLogicModel;
            before(function() {
                edges = [
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
                        node: {
                            rawContent: {
                                data: {
                                    Component: { Id: "not-a-tcm-id" },
                                    Numeric: { Id: 123 }
                                }
                            }
                        }
                    }),
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
                        node: {
                            rawContent: {
                                data: "primitive-value"
                            }
                        }
                    })
                ];

                response = ResolvedUrlUtility.collectItemIdToTcmId(edges);
            });

            it("should have returned an empty lookup", function() {
                expect(response).to.deep.equal({});
            });
        });

    });

    describe("[Method] collectLinkedItemIds", function() {
        context("[Success] Converts Lookup Keys To Numeric Item Ids", function() {
            let response: number[];

            before(function() {
                const lookup = new ResolvedUrlLookupLogicModel();
                lookup["240217"] = "tcm:58-240217";
                lookup["27805"] = "tcm:58-27805-16";

                response = ResolvedUrlUtility.collectLinkedItemIds(lookup);
            });

            it("should return the numeric item ids", function() {
                expect(response).to.have.members([240217, 27805]);
            });
        });

        context("[Success] Empty Lookup", function() {
            let response: number[];

            before(function() {
                response = ResolvedUrlUtility.collectLinkedItemIds(new ResolvedUrlLookupLogicModel());
            });

            it("should return an empty array", function() {
                expect(response).to.deep.equal([]);
            });
        });
    });

    describe("[Method] collectTcmIds", function() {
        context("[Success] Keeps The First Tcm Id For Duplicate Array Entries", function() {
            let response: ResolvedUrlLookupLogicModel;

            before(function() {
                response = ResolvedUrlUtility.collectTcmIds([
                    "tcm:58-240217",
                    "tcm:59-240217-16",
                    "tcm:58-27805-16"
                ]);
            });

            it("should preserve the first id while collecting other distinct ids", function() {
                expect(response).to.deep.equal({
                    240217: "tcm:58-240217",
                    27805: "tcm:58-27805-16"
                });
            });
        });

        context("[Success] Collects Tcm Ids Embedded In Rich Text", function() {
            let response: ResolvedUrlLookupLogicModel;

            before(function() {
                response = ResolvedUrlUtility.collectTcmIds({
                    Fields: {
                        shortDescription: {
                            Values: [
                                "<a xlink:href=\"tcm:58-240217\">Compare Hotel Features</a>"
                            ]
                        }
                    }
                });
            });

            it("should collect tcm ids from string values", function() {
                expect(response).to.deep.equal({
                    240217: "tcm:58-240217"
                });
            });
        });
    });

    describe("[Method] parseItemIdFromTcmId", function() {
        context("[Success] Parses Tcm Item Id", function() {
            let response: string | undefined;
            before(function() {
                response = ResolvedUrlUtility.parseItemIdFromTcmId("tcm:58-27805-16");
            });

            it("should return the item id", function() {
                expect(response).to.equal("27805");
            });
        });

        context("[Success] Parses Tcm Item Id Without Item Type", function() {
            let response: string | undefined;
            before(function() {
                response = ResolvedUrlUtility.parseItemIdFromTcmId("tcm:58-27805");
            });

            it("should return the item id", function() {
                expect(response).to.equal("27805");
            });
        });

        context("[Failure] Invalid Tcm Id", function() {
            let response: string | undefined;
            before(function() {
                response = ResolvedUrlUtility.parseItemIdFromTcmId("invalid-id");
            });

            it("should return undefined", function() {
                expect(response).to.not.exist;
            });
        });
    });

    describe("[Method] buildLookupFromLinks", function() {
        context("[Success] Skips Empty Resolved Urls", function() {
            let response: ResolvedUrlLookupLogicModel;

            before(function() {
                const lookup = new ResolvedUrlLookupLogicModel();
                lookup["240217"] = "tcm:58-240217";
                const linkResponse = TridionComponentLinkMockUtility.tridionComponentLinkQueryResponseModel({
                    component240217: { url: "" }
                });

                response = ResolvedUrlUtility.buildLookupFromLinks(lookup, linkResponse);
            });

            it("should not include an empty resolved url", function() {
                expect(response).to.deep.equal({});
            });
        });

        context("[Success] Builds Lookup From Matching Link Response", function() {
            let itemIdToTcmId: ResolvedUrlLookupLogicModel;
            let linkResponse: TridionComponentLinkQueryResponseModel;

            let response: ResolvedUrlLookupLogicModel;
            before(function() {
                itemIdToTcmId = new ResolvedUrlLookupLogicModel();
                itemIdToTcmId["2"] = "tcm:1-2-16";
                itemIdToTcmId["3"] = "tcm:1-3-16";

                linkResponse = TridionComponentLinkMockUtility.tridionComponentLinkQueryResponseModel({
                    component2: { url: "/resolved/two" },
                    component3: { url: "/resolved/three" }
                });

                response = ResolvedUrlUtility.buildLookupFromLinks(itemIdToTcmId, linkResponse);
            });

            it("should have returned a lookup keyed by tcm id with the matching urls", function() {
                expect(response).to.deep.equal({
                    "tcm:1-2-16": "/resolved/two",
                    "tcm:1-3-16": "/resolved/three"
                });
            });
        });

        context("[Success] Skips Item Ids Without Matching Link Entry", function() {
            let itemIdToTcmId: ResolvedUrlLookupLogicModel;
            let linkResponse: TridionComponentLinkQueryResponseModel;

            let response: ResolvedUrlLookupLogicModel;
            before(function() {
                itemIdToTcmId = new ResolvedUrlLookupLogicModel();
                itemIdToTcmId["2"] = "tcm:1-2-16";
                itemIdToTcmId["3"] = "tcm:1-3-16";

                linkResponse = TridionComponentLinkMockUtility.tridionComponentLinkQueryResponseModel({
                    component2: { url: "/resolved/two" }
                });

                response = ResolvedUrlUtility.buildLookupFromLinks(itemIdToTcmId, linkResponse);
            });

            it("should have only included the tcm id with a matching link", function() {
                expect(response).to.deep.equal({
                    "tcm:1-2-16": "/resolved/two"
                });
            });
        });

        context("[Failure] Link Response Is Undefined", function() {
            let itemIdToTcmId: ResolvedUrlLookupLogicModel;

            let response: ResolvedUrlLookupLogicModel;
            before(function() {
                itemIdToTcmId = new ResolvedUrlLookupLogicModel();
                itemIdToTcmId["2"] = "tcm:1-2-16";

                response = ResolvedUrlUtility.buildLookupFromLinks(itemIdToTcmId, undefined);
            });

            it("should have returned an empty lookup", function() {
                expect(response).to.deep.equal({});
            });
        });
    });
});
