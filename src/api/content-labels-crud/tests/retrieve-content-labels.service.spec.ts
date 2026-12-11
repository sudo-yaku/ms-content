import { UnknownHttpError } from "@udx-node/base-connector";
import { ErrorHandlingUtility } from "@udx-node/error-handling";
import {
    ContentResortAreaCodeEnum,
    GetContentLabelsQueryRequestModel
} from "@udx-node/ms-content-connector";
import {
    ContentLabelsCrudMockUtility
} from "@udx-node/ms-content-connector/test-utilities";
import {
    TridionComponentPresentationsMockUtility,
    TridionContentLabelMockUtility
} from "@udx-node/tridion-connector";
import { expect } from "chai";
import Chance from "chance";
import sinon, { SinonStub } from "sinon";
import { ContentTridionAdapter } from "../../../adapters/tridion/content.tridion.adapter";
import {
    ContentNotFoundError,
    InvalidResortAreaCodeError,
    LanguagesTooLargeError
} from "../../../errors";
import { logger } from "../../../logger";
import { ContentLabelLogicModel } from "../../../models/logic/content-label.logic.model";
import { LogicMockUtility } from "../../../test-utilities/mocks/logic.mock.utility";
import { TridionFieldsMockUtility } from "../../../test-utilities/mocks/tridion-fields.mock.utility";
import { ContentResortAreaCodeUtility } from "../../../utilities/content-resort-area-code.utility";
import { LanguageUtility } from "../../../utilities/language.utility";
import { MicrositeResolutionUtility } from "../../../utilities/microsite-resolution.utility";
import { SiteUrlUtility } from "../../../utilities/site-url.utility";
import { TridionRawContentLabelUtility } from "../../../utilities/tridion-raw-content-label.utility";
import { UrlReplaceUtility } from "../../../utilities/url-replace.utility";
import { RetrievePublicationIdService } from "../../content-crud/retrieve-publication-id.service";
import { RetrieveContentLabelsService } from "../retrieve-content-labels.service";

const chance = new Chance();

ErrorHandlingUtility.configureUtility(logger, {});

describe("[Service] RetrieveContentLabelsService", function() {
    describe("[Method] getContentLabels", function() {
        // Setup Shared Test Variables
        let resolveResortAreaCodeConfigsStub: SinonStub;
        let resolveContentLanguagesStub: SinonStub;
        let getContentLabelsStub: SinonStub;
        let updateLabelsMultimediaUrlsStub: SinonStub;

        before(function() {
            resolveResortAreaCodeConfigsStub = sinon.stub(ContentResortAreaCodeUtility, "resolveResortAreaCodeConfigs");
            resolveContentLanguagesStub = sinon.stub(LanguageUtility, "resolveContentLanguages");
            getContentLabelsStub = sinon.stub(ContentTridionAdapter, "getContentLabels");
            updateLabelsMultimediaUrlsStub = sinon.stub(UrlReplaceUtility, "updateLabelsMultimediaUrls");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Sanity Test", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let response: ContentLabelLogicModel;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = "en/US";
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();

                const contentResponse = TridionContentLabelMockUtility.tridionContentLabellResponseModel();
                const contentLogic = LogicMockUtility.contentLabelLogicModel();
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getContentLabelsStub.resolves(contentResponse);
                updateLabelsMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await RetrieveContentLabelsService.getContentLabels(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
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

            it("should have lastModifiedAt", function() {
                expect(response.lastModifiedAt).to.exist;
                expect(response.lastModifiedAt).to.be.a("string");
            });
        });

        context("[Failure] Accept Language Too Large", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let response: ContentLabelLogicModel;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = chance.string({ length: 110 });
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();

                const contentResponse = TridionContentLabelMockUtility.tridionContentLabellResponseModel();
                const contentLogic = LogicMockUtility.contentLabelLogicModel();
                resolveResortAreaCodeConfigsStub.returns(undefined);
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getContentLabelsStub.resolves(contentResponse);
                updateLabelsMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await RetrieveContentLabelsService.getContentLabels(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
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
                expect(errorResponse).to.be.instanceof(LanguagesTooLargeError);
            });
        });

        context("[Failure] Resort Area Code Not Valid", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let response: ContentLabelLogicModel;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = "en/US";
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();

                const contentResponse = TridionContentLabelMockUtility.tridionContentLabellResponseModel();
                const contentLogic = LogicMockUtility.contentLabelLogicModel();
                resolveResortAreaCodeConfigsStub.returns(undefined);
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getContentLabelsStub.resolves(contentResponse);
                updateLabelsMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await RetrieveContentLabelsService.getContentLabels(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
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
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let response: ContentLabelLogicModel;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = "en/US";
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel({
                    resolvemultimedia: true
                });

                const contentResponse = TridionContentLabelMockUtility.tridionContentLabellResponseModel();
                const contentLogic = LogicMockUtility.contentLabelLogicModel();
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getContentLabelsStub.resolves(contentResponse);
                updateLabelsMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await RetrieveContentLabelsService.getContentLabels(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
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

        context("[Failure] Content Not Found, returns 404", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = "en/US";
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getContentLabelsStub.throws(new UnknownHttpError({ message: "test message" }));

                try {
                    await RetrieveContentLabelsService.getContentLabels(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should throw ContentNotFoundError when content is not found", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceOf(ContentNotFoundError);
            });
        });
    });

    describe("[Method] getContentLabelsGraphQl", function() {
        let resolveResortAreaCodeConfigsStub: SinonStub;
        let resolveContentLanguagesStub: SinonStub;
        let buildSiteUrlStub: SinonStub;
        let retrievePublicationIdStub: SinonStub;
        let getContentLabelsGraphQlStub: SinonStub;
        let flattenEdgesStub: SinonStub;
        let updateLabelsMultimediaUrlsStub: SinonStub;
        let micrositePublicationIdStub: SinonStub;

        before(function() {
            resolveResortAreaCodeConfigsStub = sinon.stub(ContentResortAreaCodeUtility, "resolveResortAreaCodeConfigs");
            resolveContentLanguagesStub = sinon.stub(LanguageUtility, "resolveContentLanguages");
            buildSiteUrlStub = sinon.stub(SiteUrlUtility, "buildSiteUrl");
            retrievePublicationIdStub = sinon.stub(RetrievePublicationIdService, "retrievePublicationId");
            getContentLabelsGraphQlStub = sinon.stub(ContentTridionAdapter, "getContentLabelsGraphQl");
            flattenEdgesStub = sinon.stub(TridionRawContentLabelUtility, "flattenEdges");
            updateLabelsMultimediaUrlsStub = sinon.stub(UrlReplaceUtility, "updateLabelsMultimediaUrls");
            micrositePublicationIdStub = sinon.stub(MicrositeResolutionUtility, "retrieveMicrositePublicationId");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] should retrieve content label when valid data provided", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let response: ContentLabelLogicModel;
            let errorResponse: unknown;
            let sharedLastPublishedAt: string;
            let appLastPublishedAt: string;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = "en/US";
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();
                sharedLastPublishedAt = "2024-06-30T00:00:00-04:00";
                appLastPublishedAt = "2024-01-15T10:20:30-04:00";

                const contentResponse = TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                    edges: [
                        { node: { rawContent: { data: {} } } }
                    ]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentLabelsGraphQlStub.resolves(contentResponse);
                flattenEdgesStub.onFirstCall().returns({
                    elementSets: [{ sharedKey: "sharedValue" }],
                    latestPublishDate: sharedLastPublishedAt
                });
                flattenEdgesStub.onSecondCall().returns({
                    elementSets: [{ appKey: "appValue" }],
                    latestPublishDate: appLastPublishedAt
                });

                try {
                    response = await RetrieveContentLabelsService.getContentLabelsGraphQl(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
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

            it("should have lastModifiedAt", function() {
                expect(response.lastModifiedAt).to.exist;
                expect(response.lastModifiedAt).to.be.a("string");
            });
        });

        context("[Success] should retrieve content label when valid data provided with microsite", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let response: ContentLabelLogicModel;
            let errorResponse: unknown;
            let sharedLastPublishedAt: string;
            let appLastPublishedAt: string;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = "en/US";
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel({ publication_type: "youth" });
                sharedLastPublishedAt = "2024-01-15T10:20:30.000Z";
                appLastPublishedAt = "2024-06-30T00:00:00.000Z";

                const contentResponse = TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                    edges: [
                        { node: { rawContent: { data: {} } } }
                    ]
                });
                micrositePublicationIdStub.resolves(TridionFieldsMockUtility.publicationId());
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentLabelsGraphQlStub.resolves(contentResponse);
                flattenEdgesStub.onFirstCall().returns({
                    elementSets: [{ sharedKey: "sharedValue" }],
                    latestRevisionDate: sharedLastPublishedAt
                });
                flattenEdgesStub.onSecondCall().returns({
                    elementSets: [{ appKey: "appValue" }],
                    latestRevisionDate: appLastPublishedAt
                });

                try {
                    response = await RetrieveContentLabelsService.getContentLabelsGraphQl(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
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

            it("should have lastModifiedAt", function() {
                expect(response.lastModifiedAt).to.exist;
                expect(response.lastModifiedAt).to.be.a("string");
            });

            it("should call for the microsite publication id", function() {
                expect(micrositePublicationIdStub.callCount).to.equal(1);
            });
        });

        context("[Success] LastPublishedAt Falls Back To Shared When App Has None", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let response: ContentLabelLogicModel;
            let errorResponse: unknown;
            let sharedLastPublishedAt: string;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = "en/US";
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();
                sharedLastPublishedAt = "2024-01-15T10:20:30-04:00";

                const contentResponse = TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                    edges: [
                        { node: { rawContent: { data: {} } } }
                    ]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentLabelsGraphQlStub.resolves(contentResponse);
                flattenEdgesStub.onFirstCall().returns({
                    elementSets: [{ sharedKey: "sharedValue" }],
                    latestPublishDate: sharedLastPublishedAt
                });
                flattenEdgesStub.onSecondCall().returns({
                    elementSets: [{ appKey: "appValue" }],
                    latestPublishDate: undefined
                });

                try {
                    response = await RetrieveContentLabelsService.getContentLabelsGraphQl(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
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

            it("should carry LastPublishedAt inside elements, sourced from the shared publication when the app publication has none", function() {
                expect(response.elements).to.have.property("LastPublishedAt", sharedLastPublishedAt);
            });
        });

        context("[Failure] Accept Language Too Large", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let response: ContentLabelLogicModel;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = chance.string({ length: 110 });
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();

                try {
                    response = await RetrieveContentLabelsService.getContentLabelsGraphQl(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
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
                expect(errorResponse).to.be.instanceof(LanguagesTooLargeError);
            });
        });

        context("[Failure] Resort Area Code Not Valid", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let response: ContentLabelLogicModel;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = "en/US";
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();

                resolveResortAreaCodeConfigsStub.returns(undefined);

                try {
                    response = await RetrieveContentLabelsService.getContentLabelsGraphQl(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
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
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let response: ContentLabelLogicModel;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = "en/US";
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel({
                    resolvemultimedia: true
                });

                const contentResponse = TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                    edges: [
                        { node: { rawContent: { data: {} } } }
                    ]
                });

                const multimediaResolved = LogicMockUtility.contentLabelLogicModel({
                    elements: { sharedKey: "sharedValue", appKey: "https://cdn/resolved.jpg" }
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentLabelsGraphQlStub.resolves(contentResponse);
                flattenEdgesStub.onFirstCall().returns({
                    elementSets: [{ sharedKey: "sharedValue" }],
                    latestPublishDate: undefined
                });
                flattenEdgesStub.onSecondCall().returns({
                    elementSets: [{ appKey: "appValue" }],
                    latestPublishDate: undefined
                });
                updateLabelsMultimediaUrlsStub.returns(multimediaResolved);

                try {
                    response = await RetrieveContentLabelsService.getContentLabelsGraphQl(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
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

            it("should have called updateLabelsMultimediaUrls", function() {
                expect(updateLabelsMultimediaUrlsStub.called).to.equal(true);
            });
        });

        context("[Failure] Content Not Found, returns 404", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = "en/US";
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getContentLabelsGraphQlStub.throws(new UnknownHttpError({ message: "test message" }));

                try {
                    await RetrieveContentLabelsService.getContentLabelsGraphQl(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should throw ContentNotFoundError when content is not found", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceOf(ContentNotFoundError);
            });
        });

        context("[Success] contentLabelsId Is Shared", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let response: ContentLabelLogicModel;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "shared";
                acceptLanguage = "en/US";
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();

                const contentResponse = TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                    edges: [
                        { node: { rawContent: { data: {} } } }
                    ]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentLabelsGraphQlStub.resolves(contentResponse);
                flattenEdgesStub.returns({
                    elementSets: [{ sharedKey: "sharedValue" }],
                    latestPublishDate: undefined
                });

                try {
                    response = await RetrieveContentLabelsService.getContentLabelsGraphQl(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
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

            it("should only fetch the shared labels once", function() {
                expect(getContentLabelsGraphQlStub.callCount).to.equal(1);
            });
        });

        context("[Success] Adapter Returns Undefined Connection", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let response: ContentLabelLogicModel;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = "en/US";
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentLabelsGraphQlStub.resolves(undefined);

                try {
                    response = await RetrieveContentLabelsService.getContentLabelsGraphQl(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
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

            it("should have thrown a ContentNotFoundError", function() {
                expect(errorResponse).to.be.instanceOf(ContentNotFoundError);
            });
        });

        context("[Success] Flatten Returns Undefined And Labels Have Undefined Elements", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let response: ContentLabelLogicModel;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = "en/US";
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();

                const sharedResponse = TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                    edges: [
                        { node: { rawContent: { data: {} } } },
                        { node: { rawContent: { data: {} } } }
                    ]
                });
                const appResponse = TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                    edges: [
                        { node: { rawContent: { data: {} } } },
                        { node: { rawContent: { data: {} } } }
                    ]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentLabelsGraphQlStub.onFirstCall().resolves(sharedResponse);
                getContentLabelsGraphQlStub.onSecondCall().resolves(appResponse);
                // Both shared and app edge walks produce no flattened element sets,
                // so `hasMergedElements` stays false and labels remains undefined.
                flattenEdgesStub.returns({ elementSets: [], latestPublishDate: undefined });

                try {
                    response = await RetrieveContentLabelsService.getContentLabelsGraphQl(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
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

            it("should throw ContentNotFoundError when merged elements remain empty", function() {
                expect(errorResponse).to.be.instanceOf(ContentNotFoundError);
            });
        });

        context("[Failure] All Languages Fail", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let response: ContentLabelLogicModel;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = "en/US";
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.rejects(new Error("publication lookup failed"));

                try {
                    response = await RetrieveContentLabelsService.getContentLabelsGraphQl(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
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

            it("should throw ContentNotFoundError when labels remain undefined", function() {
                expect(errorResponse).to.be.instanceOf(ContentNotFoundError);
            });
        });

        context("[Failure] Merged Elements Empty returns 404", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let acceptLanguage: string;
            let queryParams: GetContentLabelsQueryRequestModel;
            let response: ContentLabelLogicModel;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = "test-content-label";
                acceptLanguage = "en/US";
                queryParams = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();

                const emptyResponse = TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                    edges: []
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getContentLabelsGraphQlStub.resolves(emptyResponse);

                try {
                    response = await RetrieveContentLabelsService.getContentLabelsGraphQl(resortAreaCode, contentLabelsId, acceptLanguage, queryParams);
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

            it("should throw ContentNotFoundError when merged elements are empty", function() {
                expect(errorResponse).to.be.instanceOf(ContentNotFoundError);
            });
        });
    });
});
