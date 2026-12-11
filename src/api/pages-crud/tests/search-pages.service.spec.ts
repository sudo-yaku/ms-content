import { UnknownHttpError } from "@udx-node/base-connector";
import { ErrorHandlingUtility } from "@udx-node/error-handling";
import {
    ContentResortAreaCodeEnum,
    GetPagesQueryRequestModel
} from "@udx-node/ms-content-connector";
import {
    ContentPagesCrudMockUtility
} from "@udx-node/ms-content-connector/test-utilities";
import { expect } from "chai";
import sinon, { SinonStub } from "sinon";
import { ContentTridionAdapter } from "../../../adapters/tridion/content.tridion.adapter";
import { InvalidResortAreaCodeError } from "../../../errors";
import { logger } from "../../../logger";
import { PageLogicModel } from "../../../models/logic/page.logic.model";
import { LogicMockUtility } from "../../../test-utilities/mocks/logic.mock.utility";
import { TridionFieldsMockUtility } from "../../../test-utilities/mocks/tridion-fields.mock.utility";
import { TridionLogicModelsMockUtility } from "../../../test-utilities/mocks/tridion-service-models.mock.utility";
import { ContentResortAreaCodeUtility } from "../../../utilities/content-resort-area-code.utility";
import { LanguageUtility } from "../../../utilities/language.utility";
import { MicrositeResolutionUtility } from "../../../utilities/microsite-resolution.utility";
import { PageResourceUtility } from "../../../utilities/page-resource.utility";
import { SiteUrlUtility } from "../../../utilities/site-url.utility";
import { RetrievePublicationIdService } from "../../content-crud/retrieve-publication-id.service";
import { SearchPagesService } from "../search-pages.service";

ErrorHandlingUtility.configureUtility(logger, {});

describe("[Service] SearchPagesService", function() {
    describe("[Method] searchPages", function() {
        // Setup Shared Test Variables
        let resolveResortAreaCodeConfigsStub: SinonStub;
        let resolveContentLanguagesStub: SinonStub;
        let getPageStub: SinonStub;

        before(function() {
            resolveResortAreaCodeConfigsStub = sinon.stub(ContentResortAreaCodeUtility, "resolveResortAreaCodeConfigs");
            resolveContentLanguagesStub = sinon.stub(LanguageUtility, "resolveContentLanguages");
            getPageStub = sinon.stub(ContentTridionAdapter, "getPage");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Sanity Test", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getPageStub.resolves(TridionLogicModelsMockUtility.tridionPageResponseLogicModel());

                try {
                    response = await SearchPagesService.searchPages(resortAreaCode, acceptLanguage, queryParams);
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

        context("[Failure] Resort Area Code Not Valid", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });

                resolveResortAreaCodeConfigsStub.returns(undefined);
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getPageStub.resolves(TridionLogicModelsMockUtility.tridionPageResponseLogicModel());

                try {
                    response = await SearchPagesService.searchPages(resortAreaCode, acceptLanguage, queryParams);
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

        context("[Success] No ids provided", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel();

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getPageStub.throws(new UnknownHttpError({ message: "test message" }));

                try {
                    response = await SearchPagesService.searchPages(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have returned a response", function() {
                expect(response).to.exist;
                expect(response.length).to.equal(0);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Success] Get Content Failed", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getPageStub.throws(new UnknownHttpError({ message: "test message" }));

                try {
                    response = await SearchPagesService.searchPages(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have returned an empty array response", function() {
                expect(response).to.exist;
                expect(response.length).to.equal(0);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });
    });

    describe("[Method] searchPagesGraphQl", function() {
        let resolveResortAreaCodeConfigsStub: SinonStub;
        let resolveContentLanguagesStub: SinonStub;
        let buildSiteUrlStub: SinonStub;
        let retrievePublicationIdStub: SinonStub;
        let getPageGraphQlStub: SinonStub;
        let getDynamicComponentLinksStub: SinonStub;
        let getComponentPresentationGraphQlStub: SinonStub;
        let micrositePublicationIdStub: SinonStub;

        before(function() {
            resolveResortAreaCodeConfigsStub = sinon.stub(ContentResortAreaCodeUtility, "resolveResortAreaCodeConfigs");
            resolveContentLanguagesStub = sinon.stub(LanguageUtility, "resolveContentLanguages");
            buildSiteUrlStub = sinon.stub(SiteUrlUtility, "buildSiteUrl");
            retrievePublicationIdStub = sinon.stub(RetrievePublicationIdService, "retrievePublicationId");
            getPageGraphQlStub = sinon.stub(ContentTridionAdapter, "getPageGraphQl");
            getDynamicComponentLinksStub = sinon.stub(ContentTridionAdapter, "getDynamicComponentLinks");
            getComponentPresentationGraphQlStub = sinon.stub(ContentTridionAdapter, "getComponentPresentationGraphQl");
            micrositePublicationIdStub = sinon.stub(MicrositeResolutionUtility, "retrieveMicrositePublicationId");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Returns Page Data", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["index.html"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({
                    rawContent: {
                        data: {
                            RevisionDate: "2025-10-06T20:24:57.203Z",
                            Filename: "index",
                            Schema: { Title: "Page Metadata" }
                        }
                    }
                });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should preserve the requested response id", function() {
                expect(response[0].id).to.equal("index.html");
            });

            it("should call Tridion with page URL", function() {
                expect(getPageGraphQlStub.firstCall.args).to.deep.equal([
                    LogicMockUtility.resortAreaCodeConfigLogicModel().resortAreaCode,
                    SiteUrlUtility.NAMESPACE_ID,
                    42,
                    "/uor/en/us/index.html",
                    false,
                    "web"
                ]);
            });

            it("should have omitted the full Tridion metadata for UOR", function() {
                expect(response[0].data.Schema).to.equal(undefined);
            });
        });

        context("[Success] Returns USH Page Data With Full Tridion Metadata", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let pageSchema: { Title: string };
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.USH;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["index.html"]
                });
                pageSchema = { Title: "Page Metadata" };

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel({
                    resortAreaCode: ContentResortAreaCodeEnum.USH
                }));
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/ush/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({
                    rawContent: {
                        data: {
                            RevisionDate: "2025-10-06T20:24:57.203Z",
                            Filename: "index",
                            Schema: pageSchema
                        }
                    }
                });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should have retained the full Tridion metadata", function() {
                expect(response[0].data.Schema).to.deep.equal(pageSchema);
            });
        });

        context("[Success] Returns Page Data With Microsite", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;
            let micrositePublicationId: number;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["index.html"],
                    publication_type: "youth"
                });

                micrositePublicationId = TridionFieldsMockUtility.publicationId();
                micrositePublicationIdStub.resolves(micrositePublicationId);
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({
                    rawContent: {
                        data: {
                            RevisionDate: "2025-10-06T20:24:57.203Z",
                            Filename: "index"
                        }
                    }
                });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should preserve the requested response id", function() {
                expect(response[0].id).to.equal("index.html");
            });
        });

        context("[Success] Breadcrumbs Resource URL", function() {
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                const queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["/breadcrumbs.html"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                buildSiteUrlStub.returns("http://example.com");
                retrievePublicationIdStub.resolves(1);
                getPageGraphQlStub.resolves({
                    rawContent: { data: { "tcm:1-1": { title: "Home" } } }
                });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(ContentResortAreaCodeEnum.UOR, "en/US", queryParams);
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

            it("should have return a response", function() {
                expect(response).to.exist;
                expect(response.length).to.equal(1);
            });

        });

        context("[Success] Breadcrumbs Resource URL Without Leading Slash", function() {
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                const queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["breadcrumbs.html"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                buildSiteUrlStub.returns("http://example.com");
                retrievePublicationIdStub.resolves(1);
                getPageGraphQlStub.resolves({
                    rawContent: { data: { "tcm:1-1": { title: "Home" } } }
                });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(ContentResortAreaCodeEnum.UOR, "en/US", queryParams);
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

            it("should have return a response", function() {
                expect(response).to.exist;
                expect(response.length).to.equal(1);
            });

            it("should preserve the requested response id without leading slash", function() {
                expect(response[0].id).to.equal("breadcrumbs.html");
            });

        });

        context("[Success] Sitemap Resource URL", function() {
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                const queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["/sitemap.html"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                buildSiteUrlStub.returns("http://example.com");
                retrievePublicationIdStub.resolves(1);
                getPageGraphQlStub.resolves({
                    rawContent: { content: "<urlset></urlset>" }
                });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(ContentResortAreaCodeEnum.UOR, "en/US", queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have return a response", function() {
                expect(response).to.exist;
                expect(response.length).to.equal(1);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Success] Sites Resource URL", function() {
            let response: PageLogicModel[];
            let errorResponse: unknown;
            let formatSitesStub: SinonStub;

            before(async function() {
                const queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["/sites.sitemap"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                formatSitesStub = sinon.stub(PageResourceUtility, "formatSites");
                buildSiteUrlStub.returns("http://example.com");
                retrievePublicationIdStub.resolves(1);
                getPageGraphQlStub.resolves({
                    rawContent: { content: "<sites></sites>" }
                });
                formatSitesStub.returns({ sites: [] });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(ContentResortAreaCodeEnum.UOR, "en/US", queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have return a response", function() {
                expect(response).to.exist;
                expect(response.length).to.equal(1);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Success] Preserves Root Page Response Id With Leading Slash", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["/index.html"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({
                    rawContent: {
                        data: {
                            RevisionDate: "2025-10-06T20:24:57.203Z",
                            Filename: "index"
                        }
                    }
                });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should preserve the requested response id", function() {
                expect(response[0].id).to.equal("/index.html");
            });

            it("should call Tridion with a single slash between site path and root page id", function() {
                expect(getPageGraphQlStub.firstCall.args).to.deep.equal([
                    LogicMockUtility.resortAreaCodeConfigLogicModel().resortAreaCode,
                    SiteUrlUtility.NAMESPACE_ID,
                    42,
                    "/uor/en/us/index.html",
                    false,
                    "web"
                ]);
            });
        });

        context("[Success] Preserves Page Response Id Without Leading Slash", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["system/resources.html"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({
                    rawContent: {
                        data: {
                            RevisionDate: "2025-10-06T20:24:57.203Z",
                            Filename: "resources",
                            StructureGroup: {
                                Title: "_System"
                            }
                        }
                    }
                });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should preserve the requested response id", function() {
                expect(response[0].id).to.equal("system/resources.html");
            });
        });

        context("[Success] Preserves Extensionless Page Response Id", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["resources"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({
                    rawContent: {
                        data: {
                            RevisionDate: "2025-10-06T20:24:57.203Z",
                            Filename: "resources",
                            StructureGroup: {}
                        }
                    }
                });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should preserve the requested response id", function() {
                expect(response[0].id).to.equal("resources");
            });
        });

        context("[Success] Ignores GraphQL Filename When Setting Page Response Id", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["resources"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({
                    rawContent: {
                        data: {
                            RevisionDate: "2025-10-06T20:24:57.203Z",
                            Filename: "resources.html",
                            StructureGroup: {}
                        }
                    }
                });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should preserve the requested response id", function() {
                expect(response[0].id).to.equal("resources");
            });
        });

        context("[Success] Falls Back To Requested Id When GraphQL Raw Content Is Missing", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["resources"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({ rawContent: undefined });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have returned an empty array response", function() {
                expect(response).to.deep.equal([]);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Success] Preserves Page Response Id With Leading Slash", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["/system/resources.html"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us/");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({
                    rawContent: {
                        data: {
                            RevisionDate: "2025-10-06T20:24:57.203Z",
                            Filename: "resources"
                        }
                    }
                });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should preserve the existing leading slash", function() {
                expect(response[0].id).to.equal("/system/resources.html");
            });

            it("should call Tridion with a single slash between site path and page id", function() {
                expect(getPageGraphQlStub.firstCall.args).to.deep.equal([
                    LogicMockUtility.resortAreaCodeConfigLogicModel().resortAreaCode,
                    SiteUrlUtility.NAMESPACE_ID,
                    42,
                    "/uor/en/us/system/resources.html",
                    false,
                    "web"
                ]);
            });

            it("should not call Tridion with a double slash between site path and page id", function() {
                expect(getPageGraphQlStub.firstCall.args[3]).to.not.equal("/uor/en/us//system/resources.html");
            });
        });

        context("[Success] Preserves TCM Page Response Id", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["tcm:58-23867-64"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({
                    rawContent: {
                        data: {
                            RevisionDate: "2025-10-06T20:24:57.203Z",
                            Filename: "resources"
                        }
                    }
                });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should preserve the TCM id", function() {
                expect(response[0].id).to.equal("tcm:58-23867-64");
            });

            it("should call Tridion with page ID mode", function() {
                expect(getPageGraphQlStub.firstCall.args).to.deep.equal([
                    LogicMockUtility.resortAreaCodeConfigLogicModel().resortAreaCode,
                    SiteUrlUtility.NAMESPACE_ID,
                    42,
                    23867,
                    true,
                    "web"
                ]);
            });
        });

        context("[Success] Uses Page ID Mode For Numeric Page Id", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["23867"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({
                    rawContent: {
                        data: {
                            RevisionDate: "2025-10-06T20:24:57.203Z",
                            Filename: "resources"
                        }
                    }
                });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should preserve the numeric response id", function() {
                expect(response[0].id).to.equal("23867");
            });

            it("should call Tridion with page ID mode", function() {
                expect(getPageGraphQlStub.firstCall.args).to.deep.equal([
                    LogicMockUtility.resortAreaCodeConfigLogicModel().resortAreaCode,
                    SiteUrlUtility.NAMESPACE_ID,
                    42,
                    23867,
                    true,
                    "web"
                ]);
            });
        });

        context("[Failure] Resort Area Code Not Valid", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });

                resolveResortAreaCodeConfigsStub.returns(undefined);
                resolveContentLanguagesStub.returns([acceptLanguage]);

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

        context("[Success] No ids provided", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel();

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have returned a response", function() {
                expect(response).to.exist;
                expect(response.length).to.equal(0);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Success] Resolved Url Lookup", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({
                    rawContent: {
                        data: {
                            ComponentPresentations: [
                                {
                                    Component: {
                                        Id: "tcm:58-99-16",
                                        Fields: {
                                            relatedItem: {
                                                Name: "relatedItem",
                                                Values: ["tcm:58-10-16"],
                                                FieldType: 5,
                                                LinkedComponentValues: [
                                                    {
                                                        Id: "tcm:58-10-16",
                                                        Title: "Linked Component"
                                                    }
                                                ]
                                            }
                                        }
                                    }
                                }
                            ]
                        }
                    }
                });
                getDynamicComponentLinksStub.resolves({ component10: { url: "/resolved-linked-component" } });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have returned a response", function() {
                expect(response).to.exist;
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });

            it("should have called getDynamicComponentLinks with raw content component item ids", function() {
                expect(getDynamicComponentLinksStub.firstCall.args).to.deep.equal([
                    LogicMockUtility.resortAreaCodeConfigLogicModel().resortAreaCode,
                    SiteUrlUtility.NAMESPACE_ID,
                    42,
                    [10, 99],
                    "web"
                ]);
            });

            it("should have set the resolved URL", function() {
                const linkedComponent = response[0].data.ComponentPresentations[0].Component.Fields.relatedItem.LinkedComponentValues[0];
                expect(linkedComponent.ResolvedUrl).to.equal("/resolved-linked-component");
            });
        });

        context("[Success] Resolve Url Failed", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({
                    rawContent: {
                        data: {
                            ComponentPresentations: [
                                {
                                    Component: {
                                        Fields: {
                                            relatedItem: {
                                                Name: "relatedItem",
                                                Values: ["tcm:58-10-16"],
                                                FieldType: 5,
                                                LinkedComponentValues: [
                                                    {
                                                        ResolvedUrl: "/existing-url",
                                                        Id: "tcm:58-10-16",
                                                        Title: "Linked Component"
                                                    }
                                                ]
                                            }
                                        }
                                    }
                                }
                            ]
                        }
                    }
                });
                getDynamicComponentLinksStub.rejects(new UnknownHttpError({ message: "dynamic links failure" }));

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have returned a response", function() {
                expect(response).to.exist;
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });

            it("should have called getDynamicComponentLinks", function() {
                expect(getDynamicComponentLinksStub.callCount).to.equal(1);
            });

            it("should have kept source resolved URL", function() {
                const linkedComponent = response[0].data.ComponentPresentations[0].Component.Fields.relatedItem.LinkedComponentValues[0];
                expect(linkedComponent.ResolvedUrl).to.equal("/existing-url");
            });
        });

        context("[Success] Loads Empty Component Presentation Fields", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({
                    rawContent: {
                        data: {
                            ComponentPresentations: [
                                {
                                    Component: {
                                        Id: "tcm:58-27805-16",
                                        Fields: {},
                                        MetadataFields: {}
                                    },
                                    ComponentTemplate: {
                                        Id: "tcm:58-27641-32"
                                    }
                                }
                            ]
                        }
                    }
                });
                getComponentPresentationGraphQlStub.resolves({
                    rawContent: {
                        data: {
                            Component: {
                                Id: "tcm:58-27805-16",
                                Fields: {
                                    Resource: { Values: ["samplekeyforakamaitest"] }
                                },
                                MetadataFields: {
                                    channel: { Values: ["shared"] }
                                }
                            },
                            ComponentTemplate: {
                                Id: "tcm:58-27641-32"
                            }
                        }
                    }
                });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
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

            it("should call exact component-presentation GraphQL", function() {
                expect(getComponentPresentationGraphQlStub.firstCall.args).to.deep.equal([
                    LogicMockUtility.resortAreaCodeConfigLogicModel().resortAreaCode,
                    SiteUrlUtility.NAMESPACE_ID,
                    42,
                    27805,
                    27641,
                    "web"
                ]);
            });

            it("should include loaded component fields", function() {
                const component = response[0].data.ComponentPresentations[0].Component;
                expect(component.Fields.Resource.Values).to.deep.equal(["samplekeyforakamaitest"]);
            });

            it("should include loaded component metadata fields", function() {
                const component = response[0].data.ComponentPresentations[0].Component;
                expect(component.MetadataFields.channel.Values).to.deep.equal(["shared"]);
            });
        });

        context("[Success] Component Presentation Field Load Failed", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({
                    rawContent: {
                        data: {
                            ComponentPresentations: [
                                {
                                    Component: {
                                        Id: "tcm:58-27805-16",
                                        Fields: {},
                                        MetadataFields: {}
                                    },
                                    ComponentTemplate: {
                                        Id: "tcm:58-27641-32"
                                    }
                                }
                            ]
                        }
                    }
                });
                getComponentPresentationGraphQlStub.rejects(new UnknownHttpError({ message: "component presentation failure" }));

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have returned a response", function() {
                expect(response).to.exist;
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });

            it("should keep original empty fields", function() {
                const component = response[0].data.ComponentPresentations[0].Component;
                expect(component.Fields).to.deep.equal({});
            });
        });

        context("[Success] Page Raw Content Cannot Be Flattened", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.resolves({
                    rawContent: {}
                });

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have returned an empty array response", function() {
                expect(response).to.exist;
                expect(response.length).to.equal(0);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });

            it("should not have called getDynamicComponentLinks", function() {
                expect(getDynamicComponentLinksStub.callCount).to.equal(0);
            });
        });

        context("[Success] Get Content Failed", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetPagesQueryRequestModel;
            let response: PageLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                buildSiteUrlStub.returns("https://test-url/uor/en/us");
                retrievePublicationIdStub.resolves(42);
                getPageGraphQlStub.throws(new UnknownHttpError({ message: "test message" }));

                try {
                    response = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have returned an empty array response", function() {
                expect(response).to.exist;
                expect(response.length).to.equal(0);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Success] Resource Page Missing RawContent Is Tolerated", function() {
            let response: PageLogicModel[];
            let errorResponse: unknown;
            let logUdxErrorSpy: sinon.SinonSpy;

            before(async function() {
                const queryParams = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["/breadcrumbs.html"]
                });

                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                buildSiteUrlStub.returns("http://example.com");
                retrievePublicationIdStub.resolves(1);
                getPageGraphQlStub.resolves({ rawContent: undefined });
                logUdxErrorSpy = sinon.spy(ErrorHandlingUtility, "logUdxError");

                try {
                    response = await SearchPagesService.searchPagesGraphQl(ContentResortAreaCodeEnum.UOR, "en/US", queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                logUdxErrorSpy.restore();
                sinon.reset();
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });

            it("should have returned an empty array response", function() {
                expect(response).to.exist;
                expect(response.length).to.equal(0);
            });

            it("should have logged the missing rawContent failure", function() {
                const loggedMessages = logUdxErrorSpy.getCalls().map((call) => call.args[1]);
                expect(loggedMessages).to.include("Failed to get pages from Tridion");
            });
        });
    });
});
