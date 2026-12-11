import { ContentCrudMockUtility } from "@udx-node/ms-content-connector/test-utilities";
import { TridionCategoriesMockUtility, TridionDynamicCategoriesMockUtility } from "@udx-node/tridion-connector";
import { expect } from "chai";
import Sinon from "sinon";
import { ContentTridionAdapter } from "../../../adapters/tridion/content.tridion.adapter";
import { ContentNotFoundError } from "../../../errors";
import { KeywordLogicModel } from "../../../models/logic";
import { LogicMockUtility } from "../../../test-utilities/mocks/logic.mock.utility";
import { MicrositeResolutionUtility } from "../../../utilities/microsite-resolution.utility";
import { SiteUrlUtility } from "../../../utilities/site-url.utility";
import { RetrievePublicationIdService } from "../retrieve-publication-id.service";
import { SearchKeywordsByCategoryKeyService } from "../search-keywords-by-category-key.service";

describe("[Service] SearchKeywordsByCategoryKeyService", function() {
    let buildSiteUrlStub: Sinon.SinonStub;
    let retrievePublicationIdStub: Sinon.SinonStub;
    let retrieveMicrositePublicationIdStub: Sinon.SinonStub;
    let getCategoriesGraphQlStub: Sinon.SinonStub;
    let getDynamicCategoriesGraphQlStub: Sinon.SinonStub;

    before(function() {
        buildSiteUrlStub = Sinon.stub(SiteUrlUtility, "buildSiteUrl");
        retrievePublicationIdStub = Sinon.stub(RetrievePublicationIdService, "retrievePublicationId");
        retrieveMicrositePublicationIdStub = Sinon.stub(MicrositeResolutionUtility, "retrieveMicrositePublicationId");
        getCategoriesGraphQlStub = Sinon.stub(ContentTridionAdapter, "getCategoriesGraphQl");
        getDynamicCategoriesGraphQlStub = Sinon.stub(ContentTridionAdapter, "getDynamicCategoriesGraphQl");

    });

    after(function() {
        Sinon.restore();
    });

    describe("[Method] searchKewords", function() {

        context("[Success] return the keywords", function() {
            let response: KeywordLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                try {
                    const categoryTitle = "UPR Goods Sub Category";
                    const resortAreaCodeConfig = LogicMockUtility.resortAreaCodeConfigLogicModel();
                    const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel();
                    buildSiteUrlStub.returns("/uor/en/us");
                    retrievePublicationIdStub.resolves(58);
                    getCategoriesGraphQlStub.resolves(
                        TridionCategoriesMockUtility.tridionCategoriesConnectionGraphQlResponseModel({
                            edges: [
                                TridionCategoriesMockUtility.tridionCategoriesEdgeGraphQlResponseModel({
                                    node: {
                                        title: categoryTitle,
                                        itemId: 1234
                                    }
                                })
                            ]
                        })
                    );
                    getDynamicCategoriesGraphQlStub.resolves(
                        TridionDynamicCategoriesMockUtility.tridionDynamicCategoriesQueryResponseModel({
                            category1234: TridionDynamicCategoriesMockUtility.tridionCategoryDetailsGraphQlResponseModel({
                                children: {
                                    edges: [
                                        TridionCategoriesMockUtility.tridionCategoriesEdgeGraphQlResponseModel({
                                            node: {
                                                title: "Some Title",
                                                key: "Key",
                                                description: "description"
                                            }
                                        })
                                    ]
                                }
                            })
                        })
                    );
                    response = await SearchKeywordsByCategoryKeyService.searchKeywords(
                        resortAreaCodeConfig,
                        ["en-us"],
                        categoryTitle,
                        queryParams
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                Sinon.reset();
            });

            it("should not throw an error when content is found", function() {
                expect(errorResponse).to.not.exist;
            });

            it("should not have a response", function() {
                expect(response).to.deep.equal([
                    {
                        id: "keywords-by-category-key",
                        data: [
                            {
                                Key: "Key",
                                Title: "Some Title",
                                Description: "description"
                            }
                        ],
                        schema: "keywords-by-category-key",
                        language: "en-us"
                    }
                ]);
            });

        });

        context("[Success] return the keywords for a microsite", function() {
            let response: KeywordLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                try {
                    const resortAreaCodeConfig = LogicMockUtility.resortAreaCodeConfigLogicModel();
                    const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                        publication_type: "youth"
                    });
                    buildSiteUrlStub.returns("/uor/en/us");
                    retrievePublicationIdStub.resolves(58);
                    retrieveMicrositePublicationIdStub.resolves(101);
                    getCategoriesGraphQlStub.resolves(
                        TridionCategoriesMockUtility.tridionCategoriesConnectionGraphQlResponseModel({
                            edges: [
                                TridionCategoriesMockUtility.tridionCategoriesEdgeGraphQlResponseModel({
                                    node: {
                                        title: "UPR Goods Sub Category",
                                        itemId: 1234
                                    }
                                })
                            ]
                        })
                    );
                    getDynamicCategoriesGraphQlStub.resolves(
                        TridionDynamicCategoriesMockUtility.tridionDynamicCategoriesQueryResponseModel({
                            category1234: TridionDynamicCategoriesMockUtility.tridionCategoryDetailsGraphQlResponseModel({
                                children: {
                                    edges: [
                                        TridionCategoriesMockUtility.tridionCategoriesEdgeGraphQlResponseModel({
                                            node: {
                                                title: "Some Title",
                                                key: "Youth Key",
                                                description: "description"
                                            }
                                        })
                                    ]
                                }
                            })
                        })
                    );
                    response = await SearchKeywordsByCategoryKeyService.searchKeywords(
                        resortAreaCodeConfig,
                        ["en-us"],
                        "UPR Goods Sub Category",
                        queryParams
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                Sinon.reset();
            });

            it("should not throw an error when content is found", function() {
                expect(errorResponse).to.not.exist;
            });

            it("should not have a response", function() {
                expect(response).to.deep.equal([
                    {
                        id: "keywords-by-category-key",
                        data: [
                            {
                                Key: "Youth Key",
                                Title: "Some Title",
                                Description: "description"
                            }
                        ],
                        schema: "keywords-by-category-key",
                        language: "en-us"
                    }
                ]);
            });

            it("should use the microsite publicationId in the category calls", function() {
                expect(getCategoriesGraphQlStub.firstCall.args).to.include(101);
            });
        });

        context("[Success] return the keywords for the fallback language", function() {
            let response: KeywordLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                try {
                    const resortAreaCodeConfig = LogicMockUtility.resortAreaCodeConfigLogicModel();
                    const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel();
                    buildSiteUrlStub
                        .onCall(0).returns("/uor/pt/br")
                        .onCall(1).returns("/uor/en/us");
                    retrievePublicationIdStub
                        .onCall(0).resolves(104)
                        .onCall(1).resolves(58);
                    getCategoriesGraphQlStub
                        .onCall(0).resolves(
                            TridionCategoriesMockUtility
                                .tridionCategoriesConnectionGraphQlResponseModel({
                                    edges: []
                                })
                        ).onCall(1).resolves(
                            TridionCategoriesMockUtility.tridionCategoriesConnectionGraphQlResponseModel({
                                edges: [
                                    TridionCategoriesMockUtility.tridionCategoriesEdgeGraphQlResponseModel({
                                        node: {
                                            title: "UPR Goods Sub Category",
                                            itemId: 1234
                                        }
                                    })
                                ]
                            })
                        );
                    getDynamicCategoriesGraphQlStub.resolves(
                        TridionDynamicCategoriesMockUtility.tridionDynamicCategoriesQueryResponseModel({
                            category1234: TridionDynamicCategoriesMockUtility.tridionCategoryDetailsGraphQlResponseModel({
                                children: {
                                    edges: [
                                        TridionCategoriesMockUtility.tridionCategoriesEdgeGraphQlResponseModel({
                                            node: {
                                                title: "Some Title",
                                                key: "Key",
                                                description: "description"
                                            }
                                        })
                                    ]
                                }
                            })
                        })
                    );
                    response = await SearchKeywordsByCategoryKeyService.searchKeywords(
                        resortAreaCodeConfig,
                        ["pt-br", "en-us"],
                        "UPR Goods Sub Category",
                        queryParams
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                Sinon.reset();
            });

            it("should call to the categories query twice", function() {
                expect(getCategoriesGraphQlStub.callCount).to.equal(2);
            });

            it("should not throw an error when content is found", function() {
                expect(errorResponse).to.not.exist;
            });

            it("should not have a response", function() {
                expect(response).to.deep.equal([
                    {
                        id: "keywords-by-category-key",
                        data: [
                            {
                                Key: "Key",
                                Title: "Some Title",
                                Description: "description"
                            }
                        ],
                        schema: "keywords-by-category-key",
                        language: "en-us"
                    }
                ]);
            });

        });

        context("[Failure] throws an error when no categories are found", function() {
            let response: KeywordLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                try {
                    const resortAreaCodeConfig = LogicMockUtility.resortAreaCodeConfigLogicModel();
                    const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel();
                    buildSiteUrlStub.returns("/uor/en/us");
                    retrievePublicationIdStub.resolves(58);
                    getCategoriesGraphQlStub.resolves(
                        TridionCategoriesMockUtility.tridionCategoriesConnectionGraphQlResponseModel({ edges: [] })
                    );
                    response = await SearchKeywordsByCategoryKeyService.searchKeywords(
                        resortAreaCodeConfig,
                        ["en-us"],
                        "bad-key",
                        queryParams
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                Sinon.reset();
            });

            it("should throw an error with no content found", function() {
                expect(errorResponse).to.be.instanceof(ContentNotFoundError);
            });

            it("should not have a response", function() {
                expect(response).to.not.exist;
            });
        });
    });
});
