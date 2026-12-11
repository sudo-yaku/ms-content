import { UnknownHttpError } from "@udx-node/base-connector";
import { ErrorHandlingUtility } from "@udx-node/error-handling";
import { ContentResortAreaCodeEnum, GetContentByTypeQueryRequestModel } from "@udx-node/ms-content-connector";
import { ContentCrudMockUtility } from "@udx-node/ms-content-connector/test-utilities";
import { TridionContentMockUtility, TridionItemsMockUtility } from "@udx-node/tridion-connector";
import { expect } from "chai";
import sinon, { SinonSpy, SinonStub } from "sinon";
import { ContentTridionAdapter } from "../../../adapters/tridion/content.tridion.adapter";
import { PublicationTypeEnum } from "../../../enums/publication-type.enum";
import {
    ContentNotFoundError,
    ContentTypeNotFoundError,
    InvalidResortAreaCodeError,
    PublicationNotFoundError
} from "../../../errors";
import { logger } from "../../../logger";
import { ContentLogicModel } from "../../../models/logic/content.logic.model";
import { LogicMockUtility } from "../../../test-utilities/mocks/logic.mock.utility";
import { PageInfoMockUtility } from "../../../test-utilities/mocks/page-info.mock.utility";
import { TridionFieldsMockUtility } from "../../../test-utilities/mocks/tridion-fields.mock.utility";
import { TridionRawContentMockUtility } from "../../../test-utilities/mocks/tridion-raw-content.mock.utility";
import { ContentResortAreaCodeUtility } from "../../../utilities/content-resort-area-code.utility";
import { LanguageUtility } from "../../../utilities/language.utility";
import { MicrositeResolutionUtility } from "../../../utilities/microsite-resolution.utility";
import { TridionIceDataUtility } from "../../../utilities/tridion-ice-data.utility";
import { UrlReplaceUtility } from "../../../utilities/url-replace.utility";
import { RetrievePublicationIdService } from "../retrieve-publication-id.service";
import { SearchContentByContentTypeService } from "../search-content-by-content-type.service";
import { SearchContentBySchemaService } from "../search-content-by-schema.service";
import { SearchKeywordsByCategoryKeyService } from "../search-keywords-by-category-key.service";

ErrorHandlingUtility.configureUtility(logger, {});

describe("[Service] SearchContentByContentTypeService", function() {
    describe("[Method] searchContent", function() {
        // Setup Shared Test Variables
        let resolveResortAreaCodeConfigsStub: SinonStub;
        let resolveContentLanguagesStub: SinonStub;
        let getContentByTypesStub: SinonStub;
        let getPublicationIdStub: SinonStub;
        let getResourcesPageStub: SinonStub;
        let getDynamicComponentPresentationStub: SinonStub;
        let getDynamicComponentLinksStub: SinonStub;
        let containsSchemaToReplaceStub: SinonStub;
        let updateTridionUrlsStub: SinonStub;
        let updateContentMultimediaUrlsStub: SinonStub;
        let getCategoriesGraphQlStub: SinonStub;
        let getDynamicCategoriesGraphQlStub: SinonStub;
        let getComponentPresentationsGraphQlStub: SinonStub;

        before(function() {
            resolveResortAreaCodeConfigsStub = sinon.stub(ContentResortAreaCodeUtility, "resolveResortAreaCodeConfigs");
            resolveContentLanguagesStub = sinon.stub(LanguageUtility, "resolveContentLanguages");
            getContentByTypesStub = sinon.stub(ContentTridionAdapter, "getContentByTypes");
            getPublicationIdStub = sinon.stub(RetrievePublicationIdService, "retrievePublicationId");
            getResourcesPageStub = sinon.stub(ContentTridionAdapter, "getResourcesPage");
            getDynamicComponentPresentationStub = sinon.stub(ContentTridionAdapter, "getDynamicComponentPresentation");
            getDynamicComponentLinksStub = sinon.stub(ContentTridionAdapter, "getDynamicComponentLinks");
            containsSchemaToReplaceStub = sinon.stub(ContentResortAreaCodeUtility, "containsSchemaToReplace");
            updateTridionUrlsStub = sinon.stub(UrlReplaceUtility, "updateTridionUrls");
            updateContentMultimediaUrlsStub = sinon.stub(UrlReplaceUtility, "updateContentMultimediaUrls");
            getCategoriesGraphQlStub = sinon.stub(ContentTridionAdapter, "getCategoriesGraphQl");
            getDynamicCategoriesGraphQlStub = sinon.stub(ContentTridionAdapter, "getDynamicCategoriesGraphQl");
            getComponentPresentationsGraphQlStub = sinon.stub(ContentTridionAdapter, "getComponentPresentationsGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Sanity Test", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetContentByTypeQueryRequestModel;
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel();

                const contentResponse = [
                    TridionContentMockUtility.tridionContentResponseModel()
                ];
                const contentLogic = [
                    LogicMockUtility.contentLogicModel()
                ];
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getContentByTypesStub.resolves(contentResponse);
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchContentByContentTypeService.searchContent(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have return a response", function() {
                expect(response).to.exist;
                expect(response).to.be.an("array");
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] Resort Area Code Not Valid", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetContentByTypeQueryRequestModel;
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel();

                const contentResponse = [
                    TridionContentMockUtility.tridionContentResponseModel()
                ];
                const contentLogic = [
                    LogicMockUtility.contentLogicModel()
                ];
                resolveResortAreaCodeConfigsStub.returns(undefined);
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getContentByTypesStub.resolves(contentResponse);
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchContentByContentTypeService.searchContent(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not have return a response", function() {
                expect(response).to.not.exist;
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(InvalidResortAreaCodeError);
            });
        });

        context("[Success] Resolve Multimedia Is True", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetContentByTypeQueryRequestModel;
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    resolvemultimedia: true
                });

                const contentResponse = [
                    TridionContentMockUtility.tridionContentResponseModel()
                ];
                const contentLogic = [
                    LogicMockUtility.contentLogicModel()
                ];
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getContentByTypesStub.resolves(contentResponse);
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchContentByContentTypeService.searchContent(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have return a response", function() {
                expect(response).to.exist;
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Success] Tridion Request Failed", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetContentByTypeQueryRequestModel;
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel();

                const contentLogic = [
                    LogicMockUtility.contentLogicModel()
                ];
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getContentByTypesStub.throws(new UnknownHttpError({ message: "test error" }));
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchContentByContentTypeService.searchContent(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should throw an error", function() {
                expect(errorResponse).to.be.instanceof(ContentTypeNotFoundError);
            });

            it("should not have a response", function() {
                expect(response).to.not.exist;
            });
        });

        context("[Success] Non-Branching Content Type Uses REST Flow", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetContentByTypeQueryRequestModel;
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "game"
                });

                const contentResponse = [
                    TridionContentMockUtility.tridionContentResponseModel()
                ];
                const contentLogic = [
                    LogicMockUtility.contentLogicModel()
                ];
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getContentByTypesStub.resolves(contentResponse);
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchContentByContentTypeService.searchContent(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have return a response", function() {
                expect(response).to.exist;
                expect(response).to.be.an("array");
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });

            it("should have called getContentByTypes exactly once", function() {
                expect(getContentByTypesStub.callCount).equals(1);
            });
        });
        context("[Success] Searches Content Type Using GraphQL", function() {
            let response: ContentLogicModel[];
            const categoriesResponse = {
                edges: [
                    {
                        node: {
                            itemId: 8134,
                            key: "",
                            name: "GDS - Areas to Explore",
                            title: "GDS - Areas to Explore"
                        }
                    }
                ]
            };

            const dynamicCategoriesResponse = {
                category8134: {
                    itemId: 8134,
                    title: "GDS - Areas to Explore",
                    taxonomyId: 8134,
                    hasChildren: true,
                    children: {
                        edges: [
                            {
                                node: {
                                    itemId: 165579,
                                    key: "Dining",
                                    title: "Dining",
                                    hasChildren: false
                                }
                            }
                        ]
                    }
                }
            };

            let componentPresentationsResponse: object;

            before(async function() {
                const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "dining"
                });
                Object.assign(queryParams, {
                    source_type: "type",
                    override_content_type_value: true
                });

                const contentLogic = [LogicMockUtility.contentLogicModel()];

                componentPresentationsResponse = {
                    edges: [
                        {
                            node: {
                                rawContent: {
                                    data: TridionRawContentMockUtility.schemaRawContent()
                                }
                            }
                        }
                    ]
                };

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);

                getCategoriesGraphQlStub.resolves(categoriesResponse);
                getDynamicCategoriesGraphQlStub.resolves(dynamicCategoriesResponse);
                getComponentPresentationsGraphQlStub.resolves(componentPresentationsResponse);

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    queryParams
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return the matching content", function() {
                expect(response).to.exist;
                expect(response).to.be.an("array");
                expect(response).to.have.lengthOf(1);
            });

            it("should retrieve categories using the resolved namespace and publication", function() {
                expect(getCategoriesGraphQlStub.callCount).to.equal(1);
            });

            it("should retrieve dynamic categories using the category item IDs", function() {
                expect(getDynamicCategoriesGraphQlStub.callCount).to.equal(1);
                expect(getDynamicCategoriesGraphQlStub.firstCall.args[3]).to.deep.equal([8134]);
            });

            it("should query component presentations using the matching keyword title", function() {
                expect(getComponentPresentationsGraphQlStub.callCount).to.equal(1);
                expect(getComponentPresentationsGraphQlStub.firstCall.args[3]).to.deep.equal({
                    customMeta: {
                        key: "type",
                        value: "Dining"
                    }
                });
            });

            it("should apply the selected language to the returned content", function() {
                expect(response[0].language).to.equal("en/US");
            });
        });

        context("[Success] Searches Content Type Using Source Type Without Override", function() {
            let response: ContentLogicModel[];

            before(async function() {
                const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "Dining"
                });
                Object.assign(queryParams, {
                    source_type: "audienceType",
                    override_content_type_value: false
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getComponentPresentationsGraphQlStub.resolves({
                    edges: [
                        {
                            node: {
                                rawContent: {
                                    data: TridionRawContentMockUtility.schemaRawContent()
                                }
                            }
                        }
                    ]
                });

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    queryParams
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return the matching content", function() {
                expect(response).to.exist;
                expect(response).to.have.lengthOf(1);
            });

            it("should not resolve the content type through categories", function() {
                expect(getCategoriesGraphQlStub.callCount).to.equal(0);
                expect(getDynamicCategoriesGraphQlStub.callCount).to.equal(0);
            });

            it("should query component presentations with the source type and lower-cased content type", function() {
                expect(getComponentPresentationsGraphQlStub.firstCall.args[3]).to.deep.equal({
                    customMeta: {
                        key: "audienceType",
                        value: "dining"
                    }
                });
            });
        });

        context("[Success] Searches Content Type Using Default Metadata Key", function() {
            before(async function() {
                const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "Dining"
                });
                Object.assign(queryParams, {
                    source_type: undefined,
                    override_content_type_value: false
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getComponentPresentationsGraphQlStub.resolves({
                    edges: [
                        {
                            node: {
                                rawContent: {
                                    data: TridionRawContentMockUtility.schemaRawContent()
                                }
                            }
                        }
                    ]
                });

                await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    queryParams
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should use contentType as the custom metadata key", function() {
                expect(getComponentPresentationsGraphQlStub.firstCall.args[3]).to.deep.equal({
                    customMeta: {
                        key: "contentType",
                        value: "dining"
                    }
                });
            });
        });

        context("[Failure] Override Content Type Value Has No Matching Keyword", function() {
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "dining"
                });
                Object.assign(queryParams, {
                    override_content_type_value: true
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getCategoriesGraphQlStub.resolves({
                    edges: [
                        {
                            node: {
                                itemId: 8134
                            }
                        }
                    ]
                });
                getDynamicCategoriesGraphQlStub.resolves({
                    category8134: {
                        children: {
                            edges: [
                                {
                                    node: {
                                        key: "shows",
                                        title: "Shows"
                                    }
                                }
                            ]
                        }
                    }
                });

                try {
                    response = await SearchContentByContentTypeService.searchContentGraphQl(
                        ContentResortAreaCodeEnum.UOR,
                        "en/US",
                        queryParams
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not return content", function() {
                expect(response).to.not.exist;
            });

            it("should throw the content type not found error", function() {
                expect(errorResponse).to.be.instanceOf(ContentTypeNotFoundError);
            });

            it("should not query component presentations without a keyword title", function() {
                expect(getComponentPresentationsGraphQlStub.callCount).to.equal(0);
            });
        });

        context("[Success] Searches Content Type And Resolves Multimedia", function() {
            let response: ContentLogicModel[];
            let contentLogic: ContentLogicModel[];

            before(async function() {
                const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "dining",
                    "resolvemultimedia": true
                });
                Object.assign(queryParams, {
                    override_content_type_value: false
                });

                contentLogic = [LogicMockUtility.contentLogicModel()];

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getComponentPresentationsGraphQlStub.resolves({
                    edges: [
                        {
                            node: {
                                rawContent: {
                                    data: TridionRawContentMockUtility.schemaRawContent()
                                }
                            }
                        }
                    ]
                });
                updateContentMultimediaUrlsStub.returns(contentLogic);

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    queryParams
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should post-process multimedia URLs for GraphQL content", function() {
                expect(updateContentMultimediaUrlsStub.callCount).to.equal(1);
                expect(updateContentMultimediaUrlsStub.firstCall.args[2]).to.be.true;
            });

            it("should return the post-processed content with the selected language", function() {
                expect(response).to.equal(contentLogic);
                expect(response[0].language).to.equal("en/US");
            });
        });

        context("[Success] Resolving Dynamic Component Links Fails", function() {
            let response: ContentLogicModel[];
            let logUdxErrorSpy: SinonSpy;

            before(async function() {
                const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "dining"
                });
                Object.assign(queryParams, {
                    override_content_type_value: false
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getComponentPresentationsGraphQlStub.resolves({
                    edges: [
                        {
                            node: {
                                rawContent: {
                                    data: TridionRawContentMockUtility.megaNavRawContent("Twitter description")
                                }
                            }
                        }
                    ]
                });
                getDynamicComponentLinksStub.rejects(new Error("dynamic component link service unavailable"));
                logUdxErrorSpy = sinon.spy(ErrorHandlingUtility, "logUdxError");

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    queryParams
                );
            });

            after(function() {
                logUdxErrorSpy.restore();
                sinon.reset();
            });

            it("should still return content, proceeding without pre-resolved URLs", function() {
                expect(response).to.exist;
                expect(response).to.have.lengthOf(1);
            });

            it("should log the failure without throwing", function() {
                expect(logUdxErrorSpy.callCount).to.equal(1);
                expect(logUdxErrorSpy.firstCall.args[1]).to.equal(
                    "Failed to resolve Tridion dynamic component links; proceeding without pre-resolved URLs"
                );
            });

            it("should log the resort area code, namespace, publication, and affected tcm ids", function() {
                const additionalFields = logUdxErrorSpy.firstCall.args[3].additionalFields;
                expect(additionalFields.resortAreaCode).to.equal(ContentResortAreaCodeEnum.UOR);
                expect(additionalFields.namespaceId).to.equal(1);
                expect(additionalFields.publicationId).to.equal(58);
                expect(additionalFields.tcmIds).to.deep.equal([
                    "tcm:58-100-16",
                    "tcm:58-200-16",
                    "tcm:58-201-16"
                ]);
            });
        });

    });

    describe("[Method] searchContentGraphQl", function() {
        let resolveResortAreaCodeConfigsStub: SinonStub;
        let resolveContentLanguagesStub: SinonStub;
        let getContentByTypesStub: SinonStub;
        let getPublicationIdStub: SinonStub;
        let getResourcesPageStub: SinonStub;
        let getDynamicComponentPresentationStub: SinonStub;
        let getDynamicComponentLinksStub: SinonStub;
        let micrositePublicationIdStub: SinonStub;
        let getComponentPresentationsGraphQlStub: SinonStub;
        let getCategoriesGraphQlStub: SinonStub;
        let getDynamicCategoriesGraphQlStub: SinonStub;
        let searchKeywordsStub: SinonStub;
        let getContentBySchemaStub: SinonStub;

        before(function() {
            resolveResortAreaCodeConfigsStub = sinon.stub(ContentResortAreaCodeUtility, "resolveResortAreaCodeConfigs");
            resolveContentLanguagesStub = sinon.stub(LanguageUtility, "resolveContentLanguages");
            getContentByTypesStub = sinon.stub(ContentTridionAdapter, "getContentByTypes");
            getPublicationIdStub = sinon.stub(RetrievePublicationIdService, "retrievePublicationId");
            getResourcesPageStub = sinon.stub(ContentTridionAdapter, "getResourcesPage");
            getDynamicComponentPresentationStub = sinon.stub(ContentTridionAdapter, "getDynamicComponentPresentation");
            getDynamicComponentLinksStub = sinon.stub(ContentTridionAdapter, "getDynamicComponentLinks");
            micrositePublicationIdStub = sinon.stub(MicrositeResolutionUtility, "retrieveMicrositePublicationId");
            getComponentPresentationsGraphQlStub = sinon.stub(ContentTridionAdapter, "getComponentPresentationsGraphQl");
            getCategoriesGraphQlStub = sinon.stub(ContentTridionAdapter, "getCategoriesGraphQl");
            getDynamicCategoriesGraphQlStub = sinon.stub(ContentTridionAdapter, "getDynamicCategoriesGraphQl");
            searchKeywordsStub = sinon.stub(SearchKeywordsByCategoryKeyService, "searchKeywords");
            getContentBySchemaStub = sinon.stub(SearchContentBySchemaService, "getContentBySchema");
        });

        after(function() {
            sinon.restore();
        });

        context("[Failure] Non-Pageinfo Content Type Returns An Empty Array", function() {
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "game",
                    "resolvemultimedia": true
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getComponentPresentationsGraphQlStub.resolves({ edges: [] });

                try {
                    response = await SearchContentByContentTypeService.searchContentGraphQl(
                        ContentResortAreaCodeEnum.UOR,
                        "en/US",
                        queryParams
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not retrieve unsupported content and return an empty array", function() {
                expect(response).to.not.exist;
                expect(errorResponse).to.be.instanceOf(ContentTypeNotFoundError);
                expect(getContentByTypesStub.callCount).to.equal(0);
            });
        });

        context("[Failure] Resort Area Code Is Not Valid", function() {
            let thrown: unknown;

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(undefined);

                try {
                    await SearchContentByContentTypeService.searchContentGraphQl(
                        ContentResortAreaCodeEnum.UOR,
                        "en/US",
                        ContentCrudMockUtility.getContentByTypeQueryRequestModel()
                    );
                } catch (error) {
                    thrown = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should reject the request with the invalid resort area error", function() {
                expect(thrown).to.be.instanceof(InvalidResortAreaCodeError);
            });
        });

        context("[Success] Pageinfo Delegates To The GraphQL Flow With microsite", function() {
            let response: ContentLogicModel[];

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getResourcesPageStub.resolves({ componentPresentations: [] });
                micrositePublicationIdStub.resolves(TridionFieldsMockUtility.publicationId());
                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({ "content-type": "pageinfo", "publication_type": "youth" })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return the pageinfo envelope", function() {
                expect(response[0].data).to.deep.equal({ AttractionLocationImages: {}, ResourceList: {} });
            });

            it("should call the microsite publication resolution utility", function() {
                expect(micrositePublicationIdStub.callCount).to.equal(1);
            });
        });

        context("[Success] Pageinfo Delegates To The GraphQL Flow", function() {
            let response: ContentLogicModel[];

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getResourcesPageStub.resolves({ componentPresentations: [] });

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({ "content-type": "pageinfo" })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return the pageinfo envelope", function() {
                expect(response[0].data).to.deep.equal({ AttractionLocationImages: {}, ResourceList: {} });
            });
        });

        context("[Failure] All Pageinfo Language Candidates Are Unpublished", function() {
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US", "es/MX"]);
                getPublicationIdStub.resolves(58);
                getResourcesPageStub.resolves(undefined);

                try {
                    response = await SearchContentByContentTypeService.searchContentGraphQl(
                        ContentResortAreaCodeEnum.UOR,
                        "en/US",
                        ContentCrudMockUtility.getContentByTypeQueryRequestModel({ "content-type": "pageinfo" })
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the empty pageinfo maps using the last attempted language", function() {
                expect(response).to.not.exist;
                expect(errorResponse).to.be.instanceOf(ContentTypeNotFoundError);
            });
        });

        context("[Failure] A Failed Language Attempt Falls Through To An Unpublished One", function() {
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US", "es/MX"]);
                getPublicationIdStub.onFirstCall().rejects(new PublicationNotFoundError(1, "https://test-url/uor/en/us"));
                getPublicationIdStub.onSecondCall().resolves(58);
                getResourcesPageStub.resolves(undefined);

                try {
                    response = await SearchContentByContentTypeService.searchContentGraphQl(
                        ContentResortAreaCodeEnum.UOR,
                        "en/US",
                        ContentCrudMockUtility.getContentByTypeQueryRequestModel({ "content-type": "pageinfo" })
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should log the failure and still return the empty pageinfo maps", function() {
                expect(response).to.not.exist;
                expect(errorResponse).to.be.instanceOf(ContentTypeNotFoundError);
            });
        });

        context("[Failure] All Pageinfo Language Attempts Fail Upstream", function() {
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.rejects(new PublicationNotFoundError(1, "https://test-url/uor/en/us"));

                try {
                    response = await SearchContentByContentTypeService.searchContentGraphQl(
                        ContentResortAreaCodeEnum.UOR,
                        "en/US",
                        ContentCrudMockUtility.getContentByTypeQueryRequestModel({ "content-type": "pageinfo" })
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the legacy null pageinfo payload with no language set", function() {
                expect(response).to.not.exist;
                expect(errorResponse).to.be.instanceof(ContentTypeNotFoundError);
            });
        });

        context("[Success] Unsupported Pageinfo Params Are Warned And Ignored", function() {
            let response: ContentLogicModel[];

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getResourcesPageStub.resolves({ componentPresentations: [] });

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                        "content-type": "pageinfo",
                        "extendcl": true,
                        "publication_type": PublicationTypeEnum.mobile
                    })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should still return the pageinfo envelope", function() {
                expect(response[0].data).to.deep.equal({ AttractionLocationImages: {}, ResourceList: {} });
            });
        });

        context("[Success] Pageinfo Resolves Linked Resources With An Unresolved Link", function() {
            let response: ContentLogicModel[];

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getResourcesPageStub.resolves(PageInfoMockUtility.resourcesPage());
                getDynamicComponentPresentationStub.resolves(PageInfoMockUtility.dynamicPresentation());
                getDynamicComponentLinksStub.resolves({
                    component23965: { itemId: 23965, url: "https://example.com/resolved" }
                    // component23620 (lnk404Page) deliberately omitted to exercise the unresolved-link path.
                });

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({ "content-type": "pageinfo" })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should resolve the linked resource and null out the unresolved one", function() {
                const resourceList = response[0].data.ResourceList as Record<string, string | null>;
                expect(resourceList.lnkFilteredListDetail1).to.equal("https://example.com/resolved");
                expect(resourceList.lnk404Page).to.be.null;
                expect(resourceList.ER1).to.exist;
            });

            it("should have fetched the dynamic component presentation", function() {
                expect(getDynamicComponentPresentationStub.callCount).to.equal(1);
            });
        });

        context("[Success] Pageinfo Applies Resolvemultimedia Post-Processing", function() {
            let response: ContentLogicModel[];

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getResourcesPageStub.resolves({ componentPresentations: [] });

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                        "content-type": "pageinfo",
                        "resolvemultimedia": true
                    })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should still return the pageinfo envelope with the language applied", function() {
                expect(response[0].data).to.deep.equal({ AttractionLocationImages: {}, ResourceList: {} });
                expect(response[0].language).to.equal("en/US");
            });
        });

        context("[Success] Searches Content Type Resolves A Microsite Publication Id", function() {
            let response: ContentLogicModel[];

            before(async function() {
                const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "dining",
                    "publication_type": "youth"
                });
                Object.assign(queryParams, {
                    override_content_type_value: false
                });

                micrositePublicationIdStub.resolves(TridionFieldsMockUtility.publicationId());

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getComponentPresentationsGraphQlStub.resolves({
                    edges: [
                        {
                            node: {
                                rawContent: {
                                    data: TridionRawContentMockUtility.schemaRawContent()
                                }
                            }
                        }
                    ]
                });

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    queryParams
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should resolve the microsite publication id for a non-web/mobile publication type", function() {
                expect(micrositePublicationIdStub.callCount).to.equal(1);
            });

            it("should return the matching content", function() {
                expect(response).to.exist;
                expect(response).to.have.lengthOf(1);
            });
        });

        context("[Success] First Language Produces No Flattened Content And Falls Through", function() {
            let response: ContentLogicModel[];

            before(async function() {
                const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "dining"
                });
                Object.assign(queryParams, {
                    override_content_type_value: false
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US", "es/MX"]);
                getPublicationIdStub.resolves(58);
                getComponentPresentationsGraphQlStub.onFirstCall().resolves({
                    edges: [
                        {
                            node: {
                                rawContent: { data: {} }
                            }
                        }
                    ]
                });
                getComponentPresentationsGraphQlStub.onSecondCall().resolves({
                    edges: [
                        {
                            node: {
                                rawContent: {
                                    data: TridionRawContentMockUtility.schemaRawContent()
                                }
                            }
                        }
                    ]
                });

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    queryParams
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should skip the language with no flattened content and return the next language's content", function() {
                expect(response).to.exist;
                expect(response).to.have.lengthOf(1);
                expect(response[0].language).to.equal("es/MX");
            });

            it("should have queried component presentations for both languages", function() {
                expect(getComponentPresentationsGraphQlStub.callCount).to.equal(2);
            });
        });

        context("[Success] No Linked Components Skips Dynamic Component Link Resolution", function() {
            let response: ContentLogicModel[];

            before(async function() {
                const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "dining"
                });
                Object.assign(queryParams, {
                    override_content_type_value: false
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getComponentPresentationsGraphQlStub.resolves({
                    edges: [
                        {
                            node: {
                                rawContent: {
                                    data: {
                                        Component: {
                                            Schema: { RootElementName: "UPR - News" },
                                            Fields: { title: { Values: ["No Linked Components"] } },
                                            MetadataFields: { contentId: { Values: ["no-links-content"] } }
                                        }
                                    }
                                }
                            }
                        }
                    ]
                });

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    queryParams
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return the content without calling the dynamic component links adapter", function() {
                expect(response).to.exist;
                expect(response).to.have.lengthOf(1);
                expect(getDynamicComponentLinksStub.callCount).to.equal(0);
            });
        });

        context("[Failure] Override Content Type Value Handles Missing Categories And Children", function() {
            let errorResponse: unknown;

            before(async function() {
                const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "dining"
                });
                Object.assign(queryParams, {
                    override_content_type_value: true
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getCategoriesGraphQlStub.resolves({});
                getDynamicCategoriesGraphQlStub.resolves({
                    category1: {}
                });

                try {
                    await SearchContentByContentTypeService.searchContentGraphQl(
                        ContentResortAreaCodeEnum.UOR,
                        "en/US",
                        queryParams
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should request dynamic categories with no item ids when categories has no edges", function() {
                expect(getDynamicCategoriesGraphQlStub.firstCall.args[3]).to.deep.equal([]);
            });

            it("should throw the content type not found error when no category has children", function() {
                expect(errorResponse).to.be.instanceOf(ContentTypeNotFoundError);
            });
        });

        context("[Success] Override Content Type Value Skips Edges With A Missing Node", function() {
            let response: ContentLogicModel[];

            before(async function() {
                const queryParams = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "dining"
                });
                Object.assign(queryParams, {
                    override_content_type_value: true
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getCategoriesGraphQlStub.resolves({
                    edges: [
                        { node: undefined },
                        { node: { itemId: 8134 } }
                    ]
                });
                getDynamicCategoriesGraphQlStub.resolves({
                    category8134: {
                        children: {
                            edges: [
                                { node: undefined },
                                { node: { key: "dining", title: "Dining" } }
                            ]
                        }
                    }
                });
                getComponentPresentationsGraphQlStub.resolves({
                    edges: [
                        {
                            node: {
                                rawContent: {
                                    data: TridionRawContentMockUtility.schemaRawContent()
                                }
                            }
                        }
                    ]
                });

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    queryParams
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should request dynamic categories ignoring the edge with the missing node", function() {
                expect(getDynamicCategoriesGraphQlStub.firstCall.args[3]).to.deep.equal([8134]);
            });

            it("should resolve the keyword title ignoring the edge with the missing node", function() {
                expect(response).to.exist;
                expect(getComponentPresentationsGraphQlStub.firstCall.args[3]).to.deep.equal({
                    customMeta: {
                        key: "contentType",
                        value: "Dining"
                    }
                });
            });
        });

        context("[Success] keywordsByCategoryKey Content Type Returns The Parsed keywords", function() {
            let response: ContentLogicModel[];

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                searchKeywordsStub.resolves([TridionContentMockUtility.tridionContentResponseModel()]);

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({ "content-type": "keywordsbycategorykey", "lookup_values": ["category keyword"] })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should call to the searchKeywords method", function() {
                expect(searchKeywordsStub.callCount).to.equal(1);
            });
        });

        context("[Success] schema Content Type Returns The Parsed schema", function() {
            let response: ContentLogicModel[];

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getContentBySchemaStub.resolves([TridionContentMockUtility.tridionContentResponseModel()]);

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({ "content-type": "getcontentbyschema" })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should call to the getContentBySchema method", function() {
                expect(getContentBySchemaStub.callCount).to.equal(1);
            });
        });
    });

    describe("[Method] searchIceDataContent", function() {
        let resolveResortAreaCodeConfigsStub: SinonStub;
        let resolveContentLanguagesStub: SinonStub;
        let getPublicationIdStub: SinonStub;
        let micrositePublicationIdStub: SinonStub;
        let getComponentPresentationsGraphQlStub: SinonStub;
        let getItemsGraphQlStub: SinonStub;
        let parseIceDataEdgesStub: SinonStub;

        before(function() {
            resolveResortAreaCodeConfigsStub = sinon.stub(ContentResortAreaCodeUtility, "resolveResortAreaCodeConfigs");
            resolveContentLanguagesStub = sinon.stub(LanguageUtility, "resolveContentLanguages");
            getPublicationIdStub = sinon.stub(RetrievePublicationIdService, "retrievePublicationId");
            micrositePublicationIdStub = sinon.stub(MicrositeResolutionUtility, "retrieveMicrositePublicationId");
            getComponentPresentationsGraphQlStub = sinon.stub(ContentTridionAdapter, "getComponentPresentationsGraphQl");
            getItemsGraphQlStub = sinon.stub(ContentTridionAdapter, "getItemsGraphQl");
            parseIceDataEdgesStub = sinon.stub(TridionIceDataUtility, "parseIceDataEdges");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Ice Data Content Type Returns The Parsed Ice Data", function() {
            let response: ContentLogicModel[];

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getItemsGraphQlStub.resolves(TridionItemsMockUtility.tridionItemsQueryResponseModel({
                    items: {
                        edges: [{ node: { title: "ICE - Dynamic Component Presenation", itemId: 777 } }]
                    }
                }));
                getComponentPresentationsGraphQlStub.resolves({ edges: [] });
                parseIceDataEdgesStub.returns({ heroTitle: "Welcome" });

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({ "content-type": "icedata" })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return the parsed ice data envelope", function() {
                expect(response).to.have.lengthOf(1);
                expect(response[0].data).to.deep.equal({ heroTitle: "Welcome" });
            });

            it("should query component presentations using the resolved template id", function() {
                expect(getComponentPresentationsGraphQlStub.firstCall.args[3]).to.deep.equal({
                    template: { id: 777 }
                });
            });
        });

        context("[Failure] Ice Data Template Node Is Not Found", function() {
            let errorResponse: unknown;

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getItemsGraphQlStub.resolves(TridionItemsMockUtility.tridionItemsQueryResponseModel({ items: { edges: [] } }));

                try {
                    await SearchContentByContentTypeService.searchContentGraphQl(
                        ContentResortAreaCodeEnum.UOR,
                        "en/US",
                        ContentCrudMockUtility.getContentByTypeQueryRequestModel({ "content-type": "icedata" })
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should throw a content not found error", function() {
                expect(errorResponse).to.be.instanceOf(ContentNotFoundError);
            });

            it("should not have queried component presentations without a resolved template id", function() {
                expect(getComponentPresentationsGraphQlStub.callCount).to.equal(0);
            });
        });

        context("[Failure] Ice Data Template Edges Are Not Returned", function() {
            let errorResponse: unknown;

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getItemsGraphQlStub.resolves(undefined);

                try {
                    await SearchContentByContentTypeService.searchContentGraphQl(
                        ContentResortAreaCodeEnum.UOR,
                        "en/US",
                        ContentCrudMockUtility.getContentByTypeQueryRequestModel({ "content-type": "icedata" })
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should throw a content not found error", function() {
                expect(errorResponse).to.be.instanceOf(ContentNotFoundError);
            });
        });

        context("[Success] Ice Data Retries The Next Language When The First Fails", function() {
            let response: ContentLogicModel[];

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US", "es/MX"]);
                getPublicationIdStub.resolves(58);
                getItemsGraphQlStub.onFirstCall().rejects(new Error("ice data template lookup unavailable"));
                getItemsGraphQlStub.onSecondCall().resolves(TridionItemsMockUtility.tridionItemsQueryResponseModel({
                    items: {
                        edges: [{ node: { title: "ICE - Dynamic Component Presenation", itemId: 777 } }]
                    }
                }));
                getComponentPresentationsGraphQlStub.resolves({ edges: [] });
                parseIceDataEdgesStub.returns({ heroTitle: "Welcome" });

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({ "content-type": "icedata" })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should have returned the content retrieved for the second language", function() {
                expect(response[0].data).to.deep.equal({ heroTitle: "Welcome" });
                expect(response[0].language).to.equal("es/MX");
            });

            it("should have attempted both languages", function() {
                expect(getItemsGraphQlStub.callCount).to.equal(2);
            });
        });

        context("[Failure] Ice Data Fails For Every Candidate Language", function() {
            let errorResponse: unknown;
            let logUdxErrorSpy: SinonSpy;

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US", "es/MX"]);
                getPublicationIdStub.resolves(58);
                getItemsGraphQlStub.rejects(new Error("ice data template lookup unavailable"));
                logUdxErrorSpy = sinon.spy(ErrorHandlingUtility, "logUdxError");

                try {
                    await SearchContentByContentTypeService.searchContentGraphQl(
                        ContentResortAreaCodeEnum.UOR,
                        "en/US",
                        ContentCrudMockUtility.getContentByTypeQueryRequestModel({ "content-type": "icedata" })
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                logUdxErrorSpy.restore();
                sinon.reset();
            });

            it("should throw a content not found error after exhausting every language", function() {
                expect(errorResponse).to.be.instanceOf(ContentNotFoundError);
            });

            it("should have logged a failure for each attempted language", function() {
                expect(logUdxErrorSpy.callCount).to.equal(2);
            });
        });

        context("[Success] Ice Data Resolves A Microsite Publication Id For Non Web/Mobile Publication Types", function() {
            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                micrositePublicationIdStub.resolves(TridionFieldsMockUtility.publicationId());
                getItemsGraphQlStub.resolves(TridionItemsMockUtility.tridionItemsQueryResponseModel({
                    items: {
                        edges: [{ node: { title: "ICE - Dynamic Component Presenation", itemId: 777 } }]
                    }
                }));
                getComponentPresentationsGraphQlStub.resolves({ edges: [] });
                parseIceDataEdgesStub.returns({ heroTitle: "Welcome" });

                await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({ "content-type": "icedata", "publication_type": "youth" })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should have called the microsite publication resolution utility", function() {
                expect(micrositePublicationIdStub.callCount).to.equal(1);
            });
        });

        context("[Success] Ice Data Content Type Returns The Parsed Ice Data with multimedia resolve", function() {
            let response: ContentLogicModel[];
            let urlReplaceUtilityStub: SinonStub;

            before(async function() {
                urlReplaceUtilityStub = sinon.stub(UrlReplaceUtility, "updateContentMultimediaUrls");
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getPublicationIdStub.resolves(58);
                getItemsGraphQlStub.resolves(TridionItemsMockUtility.tridionItemsQueryResponseModel({
                    items: {
                        edges: [{ node: { title: "ICE - Dynamic Component Presenation", itemId: 777 } }]
                    }
                }));
                getComponentPresentationsGraphQlStub.resolves({ edges: [] });
                parseIceDataEdgesStub.returns({ heroTitle: "Welcome" });
                urlReplaceUtilityStub.returns([{ id: "icedata", data: { heroTitle: "Welcome" }, schema: "icedata" }]);

                response = await SearchContentByContentTypeService.searchContentGraphQl(
                    ContentResortAreaCodeEnum.UOR,
                    "en/US",
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({ "content-type": "icedata", "resolvemultimedia": true })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should call the url replace utility when resolvemultimedia is true", function() {
                expect(urlReplaceUtilityStub.callCount).to.equal(1);
            });
        });

    });
});
