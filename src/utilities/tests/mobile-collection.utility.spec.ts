import { ContentResortAreaCodeEnum } from "@udx-node/ms-content-connector";
import { expect } from "chai";
import sinon, { SinonStub } from "sinon";
import { ContentTridionAdapter } from "../../adapters/tridion/content.tridion.adapter";
import { TridionMobileCollectionConfigRedisModel } from "../../models/adapters/redis";
import { ContentGraphQlLogicModel } from "../../models/logic/content-graph-ql.logic.model";
import { LogicMockUtility } from "../../test-utilities/mocks/logic.mock.utility";
import { TridionRawContentMockUtility } from "../../test-utilities/mocks/tridion-raw-content.mock.utility";
import { TridionRedisModelsMockUtility } from "../../test-utilities/mocks/tridion-redis-models.mock.utility";
import { MobileCollectionUtility } from "../mobile-collection.utility";
import { TridionRawContentUtility } from "../tridion-raw-content.utility";

describe("[Utility] MobileCollectionUtility", function() {
    describe("[Method] processMobileSetLayoutCollectionResultSet", function() {
        let getDynamicComponentPresentationsStub: SinonStub;
        let flattenStub: SinonStub;
        let config: TridionMobileCollectionConfigRedisModel;
        let publicationId: number;
        let namespaceId: number;
        let resortAreaCode: ContentResortAreaCodeEnum;

        before(function() {
            config = TridionRedisModelsMockUtility.tridionMobileCollectionConfigRedisModel();
            publicationId = 58;
            namespaceId = 1;
            resortAreaCode = ContentResortAreaCodeEnum.UOR;
            getDynamicComponentPresentationsStub = sinon.stub(ContentTridionAdapter, "getDynamicComponentPresentations");
            flattenStub = sinon.stub(TridionRawContentUtility, "flatten");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Mobile Layout Collection Data Is Null", function() {
            let content: ContentGraphQlLogicModel;
            let response: ContentGraphQlLogicModel;

            before(async function() {
                content = LogicMockUtility.contentGraphQlLogicModel();
                content.data = null;

                response = await MobileCollectionUtility.processMobileSetLayoutCollectionResultSet(
                    content, config, publicationId, namespaceId, resortAreaCode, "web"
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return the original content", function() {
                expect(response).to.equal(content);
            });

            it("should not request dynamic presentations", function() {
                expect(getDynamicComponentPresentationsStub.callCount).to.equal(0);
            });

            it("should not flatten any presentations", function() {
                expect(flattenStub.callCount).to.equal(0);
            });
        });

        context("[Success] Mobile Collection Data Is A Primitive", function() {
            let content: ContentGraphQlLogicModel;
            let response: ContentGraphQlLogicModel;

            before(async function() {
                content = LogicMockUtility.contentGraphQlLogicModel();
                content.data = "invalid-collection-data";

                response = await MobileCollectionUtility.processMobileCollectionResultSet(
                    content, config, publicationId, namespaceId, resortAreaCode, "web"
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return the original content", function() {
                expect(response).to.equal(content);
            });

            it("should not request dynamic presentations", function() {
                expect(getDynamicComponentPresentationsStub.callCount).to.equal(0);
            });

            it("should not flatten any presentations", function() {
                expect(flattenStub.callCount).to.equal(0);
            });
        });

        context("[Success] Mobile layout collection has no items", function() {
            let content: ContentGraphQlLogicModel;
            let response: ContentGraphQlLogicModel;

            before(async function() {
                content = {
                    id: "empty-collection",
                    schema: "MobileLayoutCollection",
                    data: {}
                };

                response = await MobileCollectionUtility.processMobileSetLayoutCollectionResultSet(
                    content,
                    config,
                    publicationId,
                    namespaceId,
                    resortAreaCode,
                    "web"
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return the original content", function() {
                expect(response).to.equal(content);
            });

            it("should not call dynamicComponentPresentations method", function() {
                expect(getDynamicComponentPresentationsStub.callCount).to.equal(0);
            });
        });

        context("[Success] Hydrates mobile layout collection", function() {
            let content: ContentGraphQlLogicModel;
            let response: ContentGraphQlLogicModel;

            before(async function() {
                content = {
                    id: "mobile-collection",
                    schema: "MobileLayoutCollection",
                    data: {
                        items: [
                            {
                                component: [
                                    {
                                        schemaRootName: "MobileCollection",
                                        tcmId: "tcm:58-100-16"
                                    }
                                ]
                            },
                            {
                                component: [
                                    {
                                        schemaRootName: "MobileCollection",
                                        tcmId: "tcm:58-101-16"
                                    }
                                ]
                            }
                        ]
                    }
                };

                getDynamicComponentPresentationsStub.onFirstCall().resolves({
                    component100: {
                        rawContent: {
                            data: TridionRawContentMockUtility.schemaRawContent("news-content-1", "tcm:58-100-16")
                        }
                    },
                    component101: {
                        rawContent: {
                            data: TridionRawContentMockUtility.schemaRawContent("news-content-2", "tcm:58-101-16")
                        }
                    }
                });
                getDynamicComponentPresentationsStub.onSecondCall().resolves({
                    component200: {
                        rawContent: {
                            data: TridionRawContentMockUtility.schemaRawContent("news-content-3", "tcm:58-200-16")
                        }
                    }
                });
                flattenStub.onFirstCall().returns({
                    id: "collection-component",
                    schema: "MobileCollection",
                    data: {
                        tcmId: "tcm:58-100-16",
                        items: [
                            {
                                tcmId: "tcm:58-200-16"
                            }
                        ]
                    }
                });
                flattenStub.onSecondCall().returns({
                    id: "collection-component-2",
                    schema: "MobileCollection",
                    data: {
                        tcmId: "tcm:58-101-16",
                        items: []
                    }
                });
                flattenStub.onThirdCall().returns({
                    id: "child-component",
                    schema: "MobileChild",
                    data: {
                        tcmId: "tcm:58-200-16",
                        title: "Child"
                    }
                });

                response = await MobileCollectionUtility.processMobileSetLayoutCollectionResultSet(
                    content,
                    config,
                    publicationId,
                    namespaceId,
                    resortAreaCode,
                    "web",
                    false
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should hydrate the collection component", function() {
                expect(response.data.items[0].component[0].tcmId).to.equal("tcm:58-100-16");
            });

            it("should hydrate child component items", function() {
                expect(response.data.items[0].component[0].items[0].tcmId).to.equal("tcm:58-200-16");
            });

            it("should flatten child and Leaf child component presentations", function() {
                expect(flattenStub.callCount).to.equal(3);
            });

            it("should preserve quot, lt, and gt entities in every flattened mobile component", function() {
                expect(flattenStub.getCalls().every((call) => call.args[4] === true)).to.equal(true);
            });

            it("should flatten every mobile component using the requested extendcl value", function() {
                expect(flattenStub.getCalls().every((call) => call.args[3] === false)).to.equal(true);
            });

            it("should request collection and child dynamic presentations", function() {
                expect(getDynamicComponentPresentationsStub.callCount).to.equal(2);
            });
        });

        context("[Success] Hydrates mobile set collection items", function() {
            let content: ContentGraphQlLogicModel;
            let response: ContentGraphQlLogicModel;

            before(async function() {
                content = {
                    id: "com.udx.collection.all_sets",
                    schema: "MobileSetCollection",
                    data: {
                        items: [
                            {
                                type: "OFFER_SET",
                                component: [
                                    {
                                        schemaRootName: "MobileCollection",
                                        tcmId: "tcm:58-194636",
                                        ResolvedUrl: ""
                                    }
                                ]
                            },
                            {
                                type: "EVENT_SET",
                                component: [
                                    {
                                        schemaRootName: "MobileCollection",
                                        tcmId: "tcm:58-213792",
                                        ResolvedUrl: ""
                                    }
                                ]
                            }
                        ],
                        contentId: "com.udx.collection.all_sets",
                        schemaRootName: "MobileSetCollection",
                        tcmId: "tcm:58-194698",
                        ResolvedUrl: ""
                    }
                };

                getDynamicComponentPresentationsStub.onFirstCall().resolves({
                    component194636: {
                        rawContent: {
                            data: TridionRawContentMockUtility.schemaRawContent("offer-set", "tcm:58-194636")
                        }
                    },
                    component213792: {
                        rawContent: {
                            data: TridionRawContentMockUtility.schemaRawContent("event-set", "tcm:58-213792")
                        }
                    }
                });
                getDynamicComponentPresentationsStub.onSecondCall().resolves({
                    component300000: {
                        rawContent: {
                            data: TridionRawContentMockUtility.schemaRawContent("set-child", "tcm:58-300000")
                        }
                    }
                });
                flattenStub.onFirstCall().returns({
                    id: "offer-set",
                    schema: "MobileCollection",
                    data: {
                        tcmId: "tcm:58-194636",
                        title: "Offer Set",
                        items: [
                            {
                                tcmId: "tcm:58-300000"
                            }
                        ]
                    }
                });
                flattenStub.onSecondCall().returns({
                    id: "event-set",
                    schema: "MobileCollection",
                    data: {
                        tcmId: "tcm:58-213792",
                        title: "Event Set"
                    }
                });
                flattenStub.onThirdCall().returns({
                    id: "set-child",
                    schema: "MobileChild",
                    data: {
                        tcmId: "tcm:58-300000",
                        title: "Set Child"
                    }
                });

                response = await MobileCollectionUtility.processMobileSetLayoutCollectionResultSet(
                    content,
                    config,
                    publicationId,
                    namespaceId,
                    resortAreaCode,
                    "web"
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should hydrate child component", function() {
                expect(response.data.items[0].component[0].title).to.equal("Offer Set");
                expect(response.data.items[1].component[0].title).to.equal("Event Set");
            });

            it("should hydrate leaf child components", function() {
                expect(response.data.items[0].component[0].items[0].title).to.equal("Set Child");
            });

            it("should flatten every set item presentation", function() {
                expect(flattenStub.callCount).to.equal(3);
            });

            it("should request dynamic presentations", function() {
                expect(getDynamicComponentPresentationsStub.callCount).to.equal(2);
            });
        });

        context("[Success] Hydrates mobile collection items", function() {
            let content: ContentGraphQlLogicModel;
            let response: ContentGraphQlLogicModel;

            before(async function() {
                content = {
                    id: "com.udx.onboarding.flowpage_collection_create_account",
                    schema: "MobileCollection",
                    data: {
                        Headline: "Flutter Onboarding Flow Page - Create Account",
                        type: "ONBOARDING_FLOW_SET",
                        items: [
                            {
                                schemaRootName: "MobileOnboardingFlowPage",
                                tcmId: "tcm:58-206050",
                                ResolvedUrl: ""
                            },
                            {
                                schemaRootName: "MobileOnboardingFlowPage",
                                tcmId: "tcm:58-206051",
                                ResolvedUrl: ""
                            }
                        ],
                        contentId: "com.udx.onboarding.flowpage_collection_create_account",
                        schemaRootName: "MobileCollection",
                        tcmId: "tcm:58-206052",
                        ResolvedUrl: ""
                    }
                };

                getDynamicComponentPresentationsStub.resolves({
                    component206050: {
                        rawContent: {
                            data: TridionRawContentMockUtility.schemaRawContent("create-account-page-1", "tcm:58-206050")
                        }
                    },
                    component206051: {
                        rawContent: {
                            data: TridionRawContentMockUtility.schemaRawContent("create-account-page-2", "tcm:58-206051")
                        }
                    }
                });
                flattenStub.onFirstCall().returns({
                    id: "create-account-page-1",
                    schema: "MobileOnboardingFlowPage",
                    data: {
                        tcmId: "tcm:58-206050",
                        title: "Create Account 1"
                    }
                });
                flattenStub.onSecondCall().returns({
                    id: "create-account-page-2",
                    schema: "MobileOnboardingFlowPage",
                    data: {
                        tcmId: "tcm:58-206051",
                        title: "Create Account 2"
                    }
                });

                response = await MobileCollectionUtility.processMobileCollectionResultSet(
                    content,
                    config,
                    publicationId,
                    namespaceId,
                    resortAreaCode,
                    "web"
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should hydrate mobile collection items", function() {
                expect(response.data.items[0].title).to.equal("Create Account 1");
                expect(response.data.items[1].title).to.equal("Create Account 2");
            });

            it("should flatten every mobile collection item component presentation", function() {
                expect(flattenStub.callCount).to.equal(2);
            });

            it("should request child dynamic presentations once", function() {
                expect(getDynamicComponentPresentationsStub.callCount).to.equal(1);
            });
        });

        context("[Success] Mobile Collection Items Have No TCM IDs", function() {
            let response: ContentGraphQlLogicModel;

            before(async function() {
                const content: ContentGraphQlLogicModel = {
                    id: "mobile-collection",
                    schema: "MobileCollection",
                    data: { items: [{ title: "No TCM ID" }, { tcmId: 206050 }] }
                };

                response = await MobileCollectionUtility.processMobileCollectionResultSet(
                    content, config, publicationId, namespaceId, resortAreaCode, "web"
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should remove items without string TCM IDs", function() {
                expect(response.data.items).to.deep.equal([]);
            });

            it("should not request dynamic presentations", function() {
                expect(getDynamicComponentPresentationsStub.callCount).to.equal(0);
            });
        });

        context("[Success] Skips Presentations With Missing Content IDs", function() {
            let response: ContentGraphQlLogicModel;

            before(async function() {
                const content: ContentGraphQlLogicModel = {
                    id: "mobile-collection",
                    schema: "MobileCollection",
                    data: { items: [{ tcmId: "tcm:58-206050" }] }
                };
                getDynamicComponentPresentationsStub.resolves({
                    component206050: {
                        rawContent: {
                            data: TridionRawContentMockUtility.schemaRawContent("", "tcm:58-206050")
                        }
                    }
                });
                flattenStub.callThrough();

                response = await MobileCollectionUtility.processMobileCollectionResultSet(
                    content, config, publicationId, namespaceId, resortAreaCode, "web"
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should remove the presentation that cannot be flattened", function() {
                expect(response.data.items).to.deep.equal([]);
            });

            it("should attempt to flatten the available presentation", function() {
                expect(flattenStub.callCount).to.equal(1);
            });
        });

        context("[Success] Mobile collection has no items", function() {
            let content: ContentGraphQlLogicModel;
            let response: ContentGraphQlLogicModel;

            before(async function() {
                content = {
                    id: "empty-mobile-collection",
                    schema: "MobileCollection",
                    data: {}
                };

                response = await MobileCollectionUtility.processMobileCollectionResultSet(
                    content,
                    config,
                    publicationId,
                    namespaceId,
                    resortAreaCode,
                    "web"
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return the original content", function() {
                expect(response).to.equal(content);
            });

            it("should not call dynamicComponentPresentations method", function() {
                expect(getDynamicComponentPresentationsStub.callCount).to.equal(0);
            });
        });

        context("[Success] Skips Missing Dynamic Presentations", function() {
            let content: ContentGraphQlLogicModel;
            let response: ContentGraphQlLogicModel;

            before(async function() {
                content = {
                    id: "mobile-collection",
                    schema: "MobileCollection",
                    data: {
                        items: [
                            {
                                tcmId: "tcm:58-206050"
                            },
                            {
                                tcmId: "tcm:58-206051"
                            }
                        ]
                    }
                };

                getDynamicComponentPresentationsStub.resolves({
                    component206050: {
                        rawContent: {
                            data: TridionRawContentMockUtility.schemaRawContent("available-page", "tcm:58-206050")
                        }
                    }
                });
                flattenStub.returns({
                    id: "available-page",
                    schema: "MobileOnboardingFlowPage",
                    data: {
                        tcmId: "tcm:58-206050",
                        title: "Available Page"
                    }
                });

                response = await MobileCollectionUtility.processMobileCollectionResultSet(
                    content,
                    config,
                    publicationId,
                    namespaceId,
                    resortAreaCode,
                    "web"
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should keep only the resolved dynamic presentation", function() {
                expect(response.data.items).to.deep.equal([
                    {
                        tcmId: "tcm:58-206050",
                        title: "Available Page"
                    }
                ]);
            });

            it("should flatten only available dynamic presentations", function() {
                expect(flattenStub.callCount).to.equal(1);
            });
        });

        context("[Success] Collection Items Have No TCM IDs", function() {
            let content: ContentGraphQlLogicModel;
            let response: ContentGraphQlLogicModel;

            before(async function() {
                content = {
                    id: "mobile-collection",
                    schema: "MobileLayoutCollection",
                    data: {
                        items: [
                            {
                                component: [
                                    {
                                        title: "No TCM ID"
                                    }
                                ]
                            }
                        ]
                    }
                };

                response = await MobileCollectionUtility.processMobileSetLayoutCollectionResultSet(
                    content,
                    config,
                    publicationId,
                    namespaceId,
                    resortAreaCode,
                    "web"
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should keep the collection empty after filtering unresolved components", function() {
                expect(response.data.items[0].component).to.deep.equal([]);
            });

            it("should not load dynamic component presentations", function() {
                expect(getDynamicComponentPresentationsStub.callCount).to.equal(0);
            });
        });
    });
});
