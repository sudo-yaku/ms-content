import { UnknownHttpError } from "@udx-node/base-connector";
import { ErrorHandlingUtility } from "@udx-node/error-handling";
import {
    ContentResortAreaCodeEnum,
    GetContentQueryRequestModel
} from "@udx-node/ms-content-connector";
import {
    ContentCrudMockUtility
} from "@udx-node/ms-content-connector/test-utilities";
import {
    TridionComponentPresentationsMockUtility,
    TridionContentMockUtility
} from "@udx-node/tridion-connector";
import {
    TridionComponentPresentationConnectionResponseModel
} from "@udx-node/tridion-connector";
import { expect } from "chai";
import sinon, { SinonStub } from "sinon";
import { ContentTridionAdapter } from "../../../adapters/tridion/content.tridion.adapter";
import { InvalidResortAreaCodeError } from "../../../errors";
import { logger } from "../../../logger";
import { ContentGraphQlLogicModel } from "../../../models/logic/content-graph-ql.logic.model";
import { ContentLogicModel } from "../../../models/logic/content.logic.model";
import { LogicMockUtility } from "../../../test-utilities/mocks/logic.mock.utility";
import { TridionFieldsMockUtility } from "../../../test-utilities/mocks/tridion-fields.mock.utility";
import { TridionLogicModelsMockUtility } from "../../../test-utilities/mocks/tridion-service-models.mock.utility";
import { ContentResortAreaCodeUtility } from "../../../utilities/content-resort-area-code.utility";
import { LanguageUtility } from "../../../utilities/language.utility";
import { MicrositeResolutionUtility } from "../../../utilities/microsite-resolution.utility";
import { MobileCollectionConfigResolutionUtility } from "../../../utilities/mobile-collection-config-resolution.utility";
import { MobileCollectionUtility } from "../../../utilities/mobile-collection.utility";
import { SiteUrlUtility } from "../../../utilities/site-url.utility";
import { TridionRawContentUtility } from "../../../utilities/tridion-raw-content.utility";
import { UrlReplaceUtility } from "../../../utilities/url-replace.utility";
import { RetrievePublicationIdService } from "../retrieve-publication-id.service";
import { SearchContentByIdsService } from "../search-content-by-ids.service";

ErrorHandlingUtility.configureUtility(logger, {});

describe("[Service] SearchContentByIdsService", function() {
    describe("[Method] searchContent", function() {
        // Setup Shared Test Variables
        let resolveResortAreaCodeConfigsStub: SinonStub;
        let resolveContentLanguagesStub: SinonStub;
        let getContentByIdsStub: SinonStub;
        let containsSchemaToReplaceStub: SinonStub;
        let updateTridionUrlsStub: SinonStub;
        let updateContentMultimediaUrlsStub: SinonStub;

        before(function() {
            resolveResortAreaCodeConfigsStub = sinon.stub(ContentResortAreaCodeUtility, "resolveResortAreaCodeConfigs");
            resolveContentLanguagesStub = sinon.stub(LanguageUtility, "resolveContentLanguages");
            getContentByIdsStub = sinon.stub(ContentTridionAdapter, "getContentByIds");
            containsSchemaToReplaceStub = sinon.stub(ContentResortAreaCodeUtility, "containsSchemaToReplace");
            updateTridionUrlsStub = sinon.stub(UrlReplaceUtility, "updateTridionUrls");
            updateContentMultimediaUrlsStub = sinon.stub(UrlReplaceUtility, "updateContentMultimediaUrls");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Sanity Test", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetContentQueryRequestModel;
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentQueryRequestModel();

                const contentResponse = [
                    TridionContentMockUtility.tridionContentResponseModel()
                ];
                const contentLogic = [
                    LogicMockUtility.contentLogicModel()
                ];
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getContentByIdsStub.resolves(contentResponse);
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchContentByIdsService.searchContent(resortAreaCode, acceptLanguage, queryParams);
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
            let queryParams: GetContentQueryRequestModel;
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentQueryRequestModel();

                const contentResponse = [
                    TridionContentMockUtility.tridionContentResponseModel()
                ];
                const contentLogic = [
                    LogicMockUtility.contentLogicModel()
                ];
                resolveResortAreaCodeConfigsStub.returns(undefined);
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getContentByIdsStub.resolves(contentResponse);
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchContentByIdsService.searchContent(resortAreaCode, acceptLanguage, queryParams);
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
            let queryParams: GetContentQueryRequestModel;
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentQueryRequestModel({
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
                getContentByIdsStub.resolves(contentResponse);
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchContentByIdsService.searchContent(resortAreaCode, acceptLanguage, queryParams);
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
            let queryParams: GetContentQueryRequestModel;
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentQueryRequestModel();

                const contentLogic = [
                    LogicMockUtility.contentLogicModel()
                ];
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getContentByIdsStub.throws(new UnknownHttpError({ message: "test error" }));
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchContentByIdsService.searchContent(resortAreaCode, acceptLanguage, queryParams);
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
    });

    describe("[Method] searchContentGraphQl", function() {
        // Setup Shared Test Variables
        let resolveResortAreaCodeConfigsStub: SinonStub;
        let resolveContentLanguagesStub: SinonStub;
        let buildSiteUrlStub: SinonStub;
        let retrievePublicationIdStub: SinonStub;
        let getContentByIdsGraphQlStub: SinonStub;
        let getDynamicComponentLinksStub: SinonStub;
        let flattenStub: SinonStub;
        let containsSchemaToReplaceStub: SinonStub;
        let updateTridionUrlsStub: SinonStub;
        let updateContentMultimediaUrlsStub: SinonStub;
        let retrieveMicrositePublicaitonIdStub: SinonStub;
        let processMobileSetLayoutCollectionResultSetStub: SinonStub;
        let processMobileCollectionResultSetStub: SinonStub;
        let getContentConfigsStub: SinonStub;

        before(function() {
            resolveResortAreaCodeConfigsStub = sinon.stub(ContentResortAreaCodeUtility, "resolveResortAreaCodeConfigs");
            resolveContentLanguagesStub = sinon.stub(LanguageUtility, "resolveContentLanguages");
            buildSiteUrlStub = sinon.stub(SiteUrlUtility, "buildSiteUrl");
            retrievePublicationIdStub = sinon.stub(RetrievePublicationIdService, "retrievePublicationId");
            getContentByIdsGraphQlStub = sinon.stub(ContentTridionAdapter, "getContentByIdsGraphQl");
            getDynamicComponentLinksStub = sinon.stub(ContentTridionAdapter, "getDynamicComponentLinks");
            flattenStub = sinon.stub(TridionRawContentUtility, "flatten");
            containsSchemaToReplaceStub = sinon.stub(ContentResortAreaCodeUtility, "containsSchemaToReplace");
            updateTridionUrlsStub = sinon.stub(UrlReplaceUtility, "updateTridionUrls");
            updateContentMultimediaUrlsStub = sinon.stub(UrlReplaceUtility, "updateContentMultimediaUrls");
            retrieveMicrositePublicaitonIdStub = sinon.stub(MicrositeResolutionUtility, "retrieveMicrositePublicationId");
            processMobileSetLayoutCollectionResultSetStub = sinon.stub(MobileCollectionUtility, "processMobileSetLayoutCollectionResultSet");
            processMobileCollectionResultSetStub = sinon.stub(MobileCollectionUtility, "processMobileCollectionResultSet");
            getContentConfigsStub = sinon.stub(MobileCollectionConfigResolutionUtility, "getMobileCollectionConfigs");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] GraphQl Content Retrieved", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetContentQueryRequestModel;
            let response: ContentGraphQlLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentQueryRequestModel({ extendcl: false });

                const tridionContent: TridionComponentPresentationConnectionResponseModel = {
                    edges: [
                        {
                            node: {
                                component: {
                                    lastPublishDate: "2026-01-01T00:00:00.701-04:00"
                                },
                                rawContent: {
                                    data: {
                                        Component: {
                                            Id: "tcm:1-2-16",
                                            LastPublishedDate: "2026-01-01T00:00:00.000Z"
                                        }
                                    }
                                }
                            }
                        }
                    ]
                } as unknown as TridionComponentPresentationConnectionResponseModel;

                const flattenedItem = TridionLogicModelsMockUtility.tridionContentGraphQlLogicModel({
                    id: "content-1",
                    schema: "schema-root",
                    data: {}
                });

                const contentLogic = [
                    LogicMockUtility.contentGraphQlLogicModel()
                ];

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentByIdsGraphQlStub.resolves(tridionContent);
                flattenStub.returns(flattenedItem);
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchContentByIdsService.searchContentGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should have flattened linked components using the requested extendcl value", function() {
                expect(flattenStub.firstCall.args[3]).to.equal(false);
            });

            it("should have preserved quot, lt, and gt entities to match the REST response", function() {
                expect(flattenStub.firstCall.args[4]).to.equal(true);
            });
        });

        context("[Success] GraphQl Content Retrieved With Microsite", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetContentQueryRequestModel;
            let response: ContentGraphQlLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentQueryRequestModel({ publication_type: "youth" });

                const tridionContent: TridionComponentPresentationConnectionResponseModel = {
                    edges: [
                        {
                            node: {
                                rawContent: {
                                    data: {}
                                }
                            }
                        }
                    ]
                } as unknown as TridionComponentPresentationConnectionResponseModel;

                const flattenedItem = TridionLogicModelsMockUtility.tridionContentGraphQlLogicModel({
                    id: "content-1",
                    schema: "schema-root",
                    data: {}
                });

                const contentLogic = [
                    LogicMockUtility.contentGraphQlLogicModel()
                ];

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentByIdsGraphQlStub.resolves(tridionContent);
                flattenStub.returns(flattenedItem);
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);
                const micrositePublicationId = TridionFieldsMockUtility.publicationId();
                retrieveMicrositePublicaitonIdStub.resolves(micrositePublicationId);
                try {
                    response = await SearchContentByIdsService.searchContentGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should call to the microsite resolution service", function() {
                expect(retrieveMicrositePublicaitonIdStub.callCount).to.equal(1);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Success] Mobile layout Collection Content Retrieved", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetContentQueryRequestModel;
            let response: ContentGraphQlLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentQueryRequestModel();

                const tridionContent: TridionComponentPresentationConnectionResponseModel = {
                    edges: [
                        {
                            node: {
                                component: {
                                    lastPublishDate: "2026-01-01T00:00:00.701-04:00"
                                },
                                rawContent: {
                                    data: {
                                        Component: {
                                            Id: "tcm:1-2-16",
                                            LastPublishedDate: "2026-01-01T00:00:00.000Z",
                                            Schema: {
                                                Folder: {
                                                    PublicationId: "tcm:0-58-1",
                                                    Id: "tcm:58-22832-2",
                                                    Title: "Editorial Schemas"
                                                },
                                                RootElementName: "MobileLayoutCollection",
                                                Id: "tcm:58-194284-8",
                                                Title: "Mobile Layout Collection"
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    ]
                } as unknown as TridionComponentPresentationConnectionResponseModel;

                const flattenedItem = {
                    id: "mobile-layout-collection",
                    schema: "MobileLayoutCollection",
                    data: {}
                } as ContentGraphQlLogicModel;

                const contentLogic = [
                    LogicMockUtility.contentGraphQlLogicModel()
                ];

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentByIdsGraphQlStub.resolves(tridionContent);
                flattenStub.returns(flattenedItem);
                getContentConfigsStub.resolves({
                    mobileChildComponentTemplateId: 1,
                    mobileColletionTemplateId: 2,
                    mobileAllSetAndLayoutColletionsTemplateId: 3
                });
                processMobileSetLayoutCollectionResultSetStub.resolves(flattenedItem);
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchContentByIdsService.searchContentGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should process mobile set/layout collection conten", function() {
                expect(processMobileSetLayoutCollectionResultSetStub.callCount).to.equal(1);
            });

            it("should process mobile set/layout collection content using the requested extendcl value", function() {
                expect(processMobileSetLayoutCollectionResultSetStub.firstCall.args[6]).to.equal(false);
            });

            it("should not process mobile collection content", function() {
                expect(processMobileCollectionResultSetStub.callCount).to.equal(0);
            });
        });

        context("[Success] Mobile Collection Content Retrieved", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetContentQueryRequestModel;
            let response: ContentGraphQlLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentQueryRequestModel();

                const tridionContent: TridionComponentPresentationConnectionResponseModel = {
                    edges: [
                        {
                            node: {
                                component: {
                                    lastPublishDate: "2026-01-01T00:00:00.701-04:00"
                                },
                                rawContent: {
                                    data: {
                                        Component: {
                                            Id: "tcm:1-2-16",
                                            LastPublishedDate: "2026-01-01T00:00:00.000Z",
                                            Schema: {
                                                RootElementName: "MobileCollection",
                                                Id: "tcm:58-194284-8",
                                                Title: "Mobile Collection"
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    ]
                } as unknown as TridionComponentPresentationConnectionResponseModel;

                const flattenedItem = {
                    id: "mobile-collection",
                    schema: "MobileCollection",
                    data: {}
                } as ContentGraphQlLogicModel;

                const contentLogic = [
                    LogicMockUtility.contentGraphQlLogicModel()
                ];

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentByIdsGraphQlStub.resolves(tridionContent);
                flattenStub.returns(flattenedItem);
                getContentConfigsStub.resolves({
                    mobileChildComponentTemplateId: 1,
                    mobileColletionTemplateId: 2,
                    mobileAllSetAndLayoutColletionsTemplateId: 3
                });
                processMobileCollectionResultSetStub.resolves(flattenedItem);
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchContentByIdsService.searchContentGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should process mobile collection content", function() {
                expect(processMobileCollectionResultSetStub.callCount).to.equal(1);
            });

            it("should process mobile collection content using the requested extendcl value", function() {
                expect(processMobileCollectionResultSetStub.firstCall.args[6]).to.equal(false);
            });

            it("should not process mobile set/layout collection content", function() {
                expect(processMobileSetLayoutCollectionResultSetStub.callCount).to.equal(0);
            });
        });

        context("[Success] Tridion Content Edges Is Undefined", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetContentQueryRequestModel;
            let response: ContentGraphQlLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentQueryRequestModel();

                // Force the `tridionContent?.edges ?? []` fallback on line 82 by
                // returning a response object without an `edges` property.
                const tridionContent = {} as unknown as TridionComponentPresentationConnectionResponseModel;

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentByIdsGraphQlStub.resolves(tridionContent);

                try {
                    response = await SearchContentByIdsService.searchContentGraphQl(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });

            it("should have returned an empty array", function() {
                expect(response).to.deep.equal([]);
            });

            it("should not have called flatten", function() {
                expect(flattenStub.callCount).equals(0);
            });
        });

        context("[Failure] Resort Area Code Not Valid", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetContentQueryRequestModel;
            let response: ContentGraphQlLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentQueryRequestModel();

                resolveResortAreaCodeConfigsStub.returns(undefined);

                try {
                    response = await SearchContentByIdsService.searchContentGraphQl(resortAreaCode, acceptLanguage, queryParams);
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
            let queryParams: GetContentQueryRequestModel;
            let response: ContentGraphQlLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentQueryRequestModel({
                    resolvemultimedia: true
                });

                // TridionComponentPresentationConnectionResponseModel with an
                // `edges[].node.rawContent.data` shape
                const tridionContent: TridionComponentPresentationConnectionResponseModel = {
                    edges: [
                        {
                            node: {
                                component: {
                                    lastPublishDate: "2026-01-01T00:00:00.701-04:00"
                                },
                                rawContent: {
                                    data: {
                                        Component: {
                                            Id: "tcm:1-2-16",
                                            LastPublishedDate: "2026-01-01T00:00:00.000Z"
                                        }
                                    }
                                }
                            }
                        }
                    ]
                } as unknown as TridionComponentPresentationConnectionResponseModel;

                const flattenedItem = TridionLogicModelsMockUtility.tridionContentGraphQlLogicModel({
                    id: "content-1",
                    schema: "schema-root",
                    data: {}
                });

                const contentLogic = [
                    LogicMockUtility.contentGraphQlLogicModel()
                ];

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentByIdsGraphQlStub.resolves(tridionContent);
                flattenStub.returns(flattenedItem);
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchContentByIdsService.searchContentGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should have called updateContentMultimediaUrls", function() {
                expect(updateContentMultimediaUrlsStub.callCount).equals(1);
            });
        });

        context("[Success] Tridion Request Failed", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetContentQueryRequestModel;
            let response: ContentGraphQlLogicModel[];
            let errorResponse: unknown;
            let thrownError: Error;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentQueryRequestModel();

                thrownError = new Error("unexpected tridion failure");

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentByIdsGraphQlStub.throws(thrownError);

                try {
                    response = await SearchContentByIdsService.searchContentGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

        context("[Success] Resolve Url Lookup Built From Dynamic Component Links", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetContentQueryRequestModel;
            let response: ContentGraphQlLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentQueryRequestModel();

                // Provide a valid tcm id inside rawContent.data so ResolvedUrlUtility.collectItemIdToTcmId
                // returns a non-empty lookup, which drives execution into getResolvedUrl's try block.
                const tridionContent = TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                    edges: [
                        {
                            node: {
                                rawContent: {
                                    data: {
                                        Component: { Id: "tcm:1-2-16" }
                                    }
                                }
                            }
                        }
                    ]
                });

                const flattenedItem = TridionLogicModelsMockUtility.tridionContentGraphQlLogicModel({
                    id: "content-1",
                    schema: "schema-root",
                    data: {}
                });

                const contentLogic = [
                    LogicMockUtility.contentGraphQlLogicModel()
                ];

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentByIdsGraphQlStub.resolves(tridionContent);
                getDynamicComponentLinksStub.resolves({ component2: "https://test-url/uor/en/us/resolved" });
                flattenStub.returns(flattenedItem);
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchContentByIdsService.searchContentGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should have called getDynamicComponentLinks", function() {
                expect(getDynamicComponentLinksStub.callCount).equals(1);
            });
        });

        context("[Success] Resolve Url Dynamic Component Links Request Failed", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetContentQueryRequestModel;
            let response: ContentGraphQlLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentCrudMockUtility.getContentQueryRequestModel();

                // Provide a valid tcm id so getResolvedUrl proceeds into the try block, then force the
                // dynamic-component-links call to throw so the catch branch is exercised.
                const tridionContent = TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                    edges: [
                        {
                            node: {
                                rawContent: {
                                    data: {
                                        Component: { Id: "tcm:1-2-16" }
                                    }
                                }
                            }
                        }
                    ]
                });

                const flattenedItem = TridionLogicModelsMockUtility.tridionContentGraphQlLogicModel({
                    id: "content-1",
                    schema: "schema-root",
                    data: {}
                });

                const contentLogic = [
                    LogicMockUtility.contentGraphQlLogicModel()
                ];

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentByIdsGraphQlStub.resolves(tridionContent);
                getDynamicComponentLinksStub.rejects(new UnknownHttpError({ message: "dynamic links failure" }));
                flattenStub.returns(flattenedItem);
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchContentByIdsService.searchContentGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should have called getDynamicComponentLinks", function() {
                expect(getDynamicComponentLinksStub.callCount).equals(1);
            });
        });
    });
});
