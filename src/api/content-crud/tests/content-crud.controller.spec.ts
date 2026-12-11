import { ResponseHeadersContainer } from "@udx-node/base-server";
import {
    ContentResortAreaCodeEnum,
    GetContentBySchemaQueryRequestModel,
    GetContentByTypeQueryRequestModel,
    GetContentQueryRequestModel
} from "@udx-node/ms-content-connector";
import { ContentCrudMockUtility } from "@udx-node/ms-content-connector/test-utilities";
import { expect } from "chai";
import sinon, { SinonStub } from "sinon";
import supertest from "supertest";
import { app } from "../../../apps/ms-content/app";
import { env } from "../../../env";
import { EmptyIdsError } from "../../../errors";
import { LogicMockUtility } from "../../../test-utilities/mocks/logic.mock.utility";
import { LanguageUtility } from "../../../utilities/language.utility";
import { ContentCrudController } from "../content-crud.controller";
import { SearchContentByContentTypeService } from "../search-content-by-content-type.service";
import { SearchContentByIdsService } from "../search-content-by-ids.service";
import { SearchContentBySchemaService } from "../search-content-by-schema.service";

const acceptLanguage = "en/US";
const contentLanguage = LanguageUtility.toLanguageCode(acceptLanguage);
const validResortAreaCode = ContentResortAreaCodeEnum.UOR;
const appTest = supertest(app["app"]);

describe("[Controller] ContentCrudController", function() {
    describe("[GET] searchContentByIds /resort-areas/:resortAreaCode/content", function() {
        // Setup Shared Test Variables
        let searchContentStub: SinonStub;

        before(function() {
            searchContentStub = sinon.stub(SearchContentByIdsService, "searchContent");
        });

        after(function() {
            sinon.restore();
        });

        context("[200] Success", function() {
            let queryRequest: GetContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentQueryRequestModel({
                    ids: ["test-id"]
                });
                searchContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return the Content-Language header", function() {
                expect(response.headers["content-language"]).to.equal(contentLanguage);
            });
        });

        context("[200] Success with selectedLanguage fallback to acceptLanguage", function() {
            let queryRequest: GetContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentQueryRequestModel({
                    ids: ["test-id"]
                });
                searchContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should use acceptLanguage for Content-Language when selectedLanguage is null", function() {
                expect(response.headers["content-language"]).to.equal(contentLanguage);
            });
        });

        context("[200] Empty string Accept-Language header is treated as absent", function() {
            let queryRequest: GetContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentQueryRequestModel({
                    ids: ["test-id"]
                });
                searchContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content`)
                    .set("Accept-Language", "")
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return 200 when Accept-Language is empty string", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return response data when Accept-Language is empty string", function() {
                expect(response.body).to.be.an("array").that.is.not.empty;
            });
        });

        context("[404] Invalid content ids - no content found", function() {
            let queryRequest: GetContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentQueryRequestModel({
                    ids: ["non-existent-id"]
                });
                searchContentStub.resolves([]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return 404 when no content found for given ids", function() {
                expect(response.statusCode).to.equal(404);
            });
        });

        context("[404] Empty ids", function() {
            let response: any;
            before(async function() {
                searchContentStub.resolves([]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content`)
                    .set("Accept-Language", acceptLanguage)
                    .query({ ids: [] });
            });

            after(function() {
                sinon.reset();
            });

            it("should return 404 when ids is empty array", function() {
                expect(response.statusCode).to.equal(404);
            });
        });

        context("[404] Empty ids - ids with empty string", function() {
            let response: any;
            before(async function() {
                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content`)
                    .set("Accept-Language", acceptLanguage)
                    .query({ ids: "" });
            });

            it("should return 404 when ids is empty string", function() {
                expect(response.statusCode).to.equal(404);
            });
        });

        context("[404] Empty ids - ids missing entirely", function() {
            let response: any;
            before(async function() {
                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content`)
                    .set("Accept-Language", acceptLanguage)
                    .query({});
            });

            it("should return 404 when ids is empty string", function() {
                expect(response.statusCode).to.equal(404);
            });
        });

        context("[404] Empty ids - ids undefined", function() {
            let caughtError: unknown;

            before(async function() {
                const controller = new ContentCrudController();
                const responseHeaders = { setHeader: sinon.stub() };
                try {
                    await controller.searchContentByIds(
                        validResortAreaCode,
                        acceptLanguage,
                        { ids: undefined } as unknown as GetContentQueryRequestModel,
                        responseHeaders as unknown as ResponseHeadersContainer
                    );
                } catch (error_) {
                    caughtError = error_;
                }
            });

            it("should throw EmptyIdsError when ids is undefined", function() {
                expect(caughtError).to.be.instanceOf(EmptyIdsError);
            });
        });

        context("[422] Accept-Language header exceeds 100 characters", function() {
            let queryRequest: GetContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentQueryRequestModel({
                    ids: ["test-id"]
                });
                searchContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                const oversizedLanguage = "a".repeat(101);
                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content`)
                    .set("Accept-Language", oversizedLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return 422 when Accept-Language exceeds 100 characters", function() {
                expect(response.statusCode).to.equal(422);
            });
        });

        context("[200] useGraphQl toggle enabled - routes to GraphQL logic", function() {
            let searchContentGraphQlStub: SinonStub;
            let useGraphQlStub: SinonStub;
            let queryRequest: GetContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentQueryRequestModel({
                    ids: ["test-id"]
                });
                useGraphQlStub = sinon.stub(env.featureFlag.useGraphQl, "contentById");
                useGraphQlStub.value(true);
                searchContentGraphQlStub = sinon.stub(SearchContentByIdsService, "searchContentGraphQl");
                searchContentGraphQlStub.resolves([LogicMockUtility.contentGraphQlLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                searchContentGraphQlStub.restore();
                useGraphQlStub.restore();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should call SearchContentByIdsService.searchContentGraphQl instead of searchContent", function() {
                expect(searchContentGraphQlStub.callCount).to.equal(1);
                expect(searchContentStub.callCount).to.equal(0);
            });
        });
    });

    describe("[GET] searchContentByIdsGraphQl /resort-areas/:resortAreaCode/content-graph-ql", function() {
        // Setup Shared Test Variables
        let searchContentGraphQlStub: SinonStub;

        before(function() {
            searchContentGraphQlStub = sinon.stub(SearchContentByIdsService, "searchContentGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[200] Success", function() {
            let queryRequest: GetContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentQueryRequestModel({
                    ids: ["test-id"]
                });
                searchContentGraphQlStub.resolves([LogicMockUtility.contentGraphQlLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-graph-ql`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return the Content-Language header", function() {
                expect(response.headers["content-language"]).to.equal(contentLanguage);
            });

            it("should delegate to SearchContentByIdsService.searchContentGraphQl", function() {
                expect(searchContentGraphQlStub.callCount).equals(1);
            });
        });

        context("[200] Success with selectedLanguage fallback to acceptLanguage", function() {
            let queryRequest: GetContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentQueryRequestModel({
                    ids: ["test-id"]
                });
                searchContentGraphQlStub.resolves([LogicMockUtility.contentGraphQlLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-graph-ql`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should use acceptLanguage for Content-Language when selectedLanguage is null", function() {
                expect(response.headers["content-language"]).to.equal(contentLanguage);
            });
        });

        context("[200] Empty string Accept-Language header is treated as absent", function() {
            let queryRequest: GetContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentQueryRequestModel({
                    ids: ["test-id"]
                });
                searchContentGraphQlStub.resolves([LogicMockUtility.contentGraphQlLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-graph-ql`)
                    .set("Accept-Language", "")
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return 200 when Accept-Language is empty string", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return response data when Accept-Language is empty string", function() {
                expect(response.body).to.be.an("array").that.is.not.empty;
            });
        });

        context("[404] Invalid content ids - no content found", function() {
            let queryRequest: GetContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentQueryRequestModel({
                    ids: ["non-existent-id"]
                });
                searchContentGraphQlStub.resolves([]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-graph-ql`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return 404 when no content found for given ids", function() {
                expect(response.statusCode).to.equal(404);
            });
        });

        context("[404] Empty ids", function() {
            let response: any;
            before(async function() {
                searchContentGraphQlStub.resolves([]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-graph-ql`)
                    .set("Accept-Language", acceptLanguage)
                    .query({ ids: [] });
            });

            after(function() {
                sinon.reset();
            });

            it("should return 404 when ids is empty array", function() {
                expect(response.statusCode).to.equal(404);
            });
        });

        context("[404] Empty ids - ids with empty string", function() {
            let response: any;
            before(async function() {
                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-graph-ql`)
                    .set("Accept-Language", acceptLanguage)
                    .query({ ids: "" });
            });

            it("should return 404 when ids is empty string", function() {
                expect(response.statusCode).to.equal(404);
            });
        });

        context("[404] Empty ids - ids missing entirely", function() {
            let response: any;
            before(async function() {
                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-graph-ql`)
                    .set("Accept-Language", acceptLanguage)
                    .query({});
            });

            it("should return 404 when ids is missing entirely", function() {
                expect(response.statusCode).to.equal(404);
            });
        });

        context("[404] Empty ids - ids undefined", function() {
            let caughtError: unknown;

            before(async function() {
                const controller = new ContentCrudController();
                const responseHeaders = new ResponseHeadersContainer();
                const queryParams = ContentCrudMockUtility.getContentQueryRequestModel({
                    ids: ["test-id"]
                });
                Reflect.deleteProperty(queryParams, "ids");
                try {
                    await controller.searchContentByIdsGraphQl(
                        validResortAreaCode,
                        acceptLanguage,
                        queryParams,
                        responseHeaders
                    );
                } catch (error_) {
                    caughtError = error_;
                }
            });

            it("should throw EmptyIdsError when ids is undefined", function() {
                expect(caughtError).to.be.instanceOf(EmptyIdsError);
            });
        });

        context("[422] Accept-Language header exceeds 100 characters", function() {
            let queryRequest: GetContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentQueryRequestModel({
                    ids: ["test-id"]
                });
                searchContentGraphQlStub.resolves([LogicMockUtility.contentGraphQlLogicModel()]);

                const oversizedLanguage = "a".repeat(101);
                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-graph-ql`)
                    .set("Accept-Language", oversizedLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return 422 when Accept-Language exceeds 100 characters", function() {
                expect(response.statusCode).to.equal(422);
            });
        });
    });

    describe("[GET] searchContentByContentType /resort-areas/:resortAreaCode/content-type", function() {
        // Setup Shared Test Variables
        let searchContentStub: SinonStub;

        before(function() {
            searchContentStub = sinon.stub(SearchContentByContentTypeService, "searchContent");
        });

        after(function() {
            sinon.restore();
        });

        context("[200] Success", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel();
                searchContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return the Content-Language header", function() {
                expect(response.headers["content-language"]).to.equal(contentLanguage);
            });
        });

        context("[200] Success with content-type=game", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "game"
                });
                searchContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return the Content-Language header", function() {
                expect(response.headers["content-language"]).to.equal(contentLanguage);
            });
        });

        context("[200] Success with content-type=pageinfo empty maps", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "pageinfo"
                });
                searchContentStub.resolves([LogicMockUtility.contentLogicModel({
                    id: "pageinfo",
                    schema: "pageinfo",
                    data: { AttractionLocationImages: {}, ResourceList: {} }
                })]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return the single-element array envelope", function() {
                expect(response.body).to.be.an("array").with.lengthOf(1);
                expect(response.body[0].data).to.deep.equal({ AttractionLocationImages: {}, ResourceList: {} });
            });
        });

        context("[200] Success with content-type=pageinfo null payload", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "pageinfo"
                });
                searchContentStub.resolves([LogicMockUtility.contentLogicModel({
                    id: "pageinfo",
                    schema: "pageinfo",
                    data: { AttractionLocationImages: null, ResourceList: null }
                })]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200 rather than an error", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return the null payload inside the array envelope", function() {
                expect(response.body).to.be.an("array").with.lengthOf(1);
                expect(response.body[0].data).to.deep.equal({ AttractionLocationImages: null, ResourceList: null });
            });
        });

        context("[200] Success with selectedLanguage fallback to acceptLanguage", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel();
                searchContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should use acceptLanguage for Content-Language when selectedLanguage is undefined", function() {
                expect(response.headers["content-language"]).to.equal(contentLanguage);
            });
        });

        context("[200] Success with empty content array", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel();
                searchContentStub.resolves([]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should use acceptLanguage for Content-Language when content is empty", function() {
                expect(response.headers["content-language"]).to.equal(contentLanguage);
            });

            it("should return empty array", function() {
                expect(response.body).to.deep.equal([]);
            });
        });

        context("[200] Empty string Accept-Language header is treated as absent", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel();
                searchContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type`)
                    .set("Accept-Language", "")
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return 200 when Accept-Language is empty string", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return response data when Accept-Language is empty string", function() {
                expect(response.body).to.be.an("array").that.is.not.empty;
            });
        });

        context("[422] Accept-Language header exceeds 100 characters", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel();
                searchContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                const oversizedLanguage = "a".repeat(101);
                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type`)
                    .set("Accept-Language", oversizedLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return 422 when Accept-Language exceeds 100 characters", function() {
                expect(response.statusCode).to.equal(422);
            });
        });

        context("[200] useGraphQl toggle enabled - routes to GraphQL logic", function() {
            let searchContentGraphQlStub: SinonStub;
            let useGraphQlStub: SinonStub;
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel();
                useGraphQlStub = sinon.stub(env.featureFlag.useGraphQl, "contentType");
                useGraphQlStub.value(true);
                searchContentGraphQlStub = sinon.stub(SearchContentByContentTypeService, "searchContentGraphQl");
                searchContentGraphQlStub.resolves([LogicMockUtility.contentLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                searchContentGraphQlStub.restore();
                useGraphQlStub.restore();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should call SearchContentByContentTypeService.searchContentGraphQl instead of searchContent", function() {
                expect(searchContentGraphQlStub.callCount).to.equal(1);
                expect(searchContentStub.callCount).to.equal(0);
            });
        });
    });

    describe("[GET] searchContentByContentTypeGraphQl /resort-areas/:resortAreaCode/content-type-graph-ql", function() {
        // Setup Shared Test Variables
        let searchContentStub: SinonStub;

        before(function() {
            searchContentStub = sinon.stub(SearchContentByContentTypeService, "searchContentGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[200] Success", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel();
                searchContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type-graph-ql`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return the Content-Language header", function() {
                expect(response.headers["content-language"]).to.equal(contentLanguage);
            });
        });

        context("[200] Success with content-type=game", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "game"
                });
                searchContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type-graph-ql`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return the Content-Language header", function() {
                expect(response.headers["content-language"]).to.equal(contentLanguage);
            });
        });

        context("[200] Success with content-type=pageinfo empty maps", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "pageinfo"
                });
                searchContentStub.resolves([LogicMockUtility.contentLogicModel({
                    id: "pageinfo",
                    schema: "pageinfo",
                    data: { AttractionLocationImages: {}, ResourceList: {} }
                })]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type-graph-ql`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return the single-element array envelope", function() {
                expect(response.body).to.be.an("array").with.lengthOf(1);
                expect(response.body[0].data).to.deep.equal({ AttractionLocationImages: {}, ResourceList: {} });
            });
        });

        context("[200] Success with content-type=pageinfo null payload", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                    "content-type": "pageinfo"
                });
                searchContentStub.resolves([LogicMockUtility.contentLogicModel({
                    id: "pageinfo",
                    schema: "pageinfo",
                    data: { AttractionLocationImages: null, ResourceList: null }
                })]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type-graph-ql`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200 rather than an error", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return the null payload inside the array envelope", function() {
                expect(response.body).to.be.an("array").with.lengthOf(1);
                expect(response.body[0].data).to.deep.equal({ AttractionLocationImages: null, ResourceList: null });
            });
        });

        context("[200] Success with selectedLanguage fallback to acceptLanguage", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel();
                searchContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type-graph-ql`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should use acceptLanguage for Content-Language when selectedLanguage is undefined", function() {
                expect(response.headers["content-language"]).to.equal(contentLanguage);
            });
        });

        context("[200] Success with empty content array", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel();
                searchContentStub.resolves([]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type-graph-ql`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should use acceptLanguage for Content-Language when content is empty", function() {
                expect(response.headers["content-language"]).to.equal(contentLanguage);
            });

            it("should return empty array", function() {
                expect(response.body).to.deep.equal([]);
            });
        });

        context("[200] Empty string Accept-Language header is treated as absent", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel();
                searchContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type-graph-ql`)
                    .set("Accept-Language", "")
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return 200 when Accept-Language is empty string", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return response data when Accept-Language is empty string", function() {
                expect(response.body).to.be.an("array").that.is.not.empty;
            });
        });

        context("[422] Accept-Language header exceeds 100 characters", function() {
            let queryRequest: GetContentByTypeQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentCrudMockUtility.getContentByTypeQueryRequestModel();
                searchContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                const oversizedLanguage = "a".repeat(101);
                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-type-graph-ql`)
                    .set("Accept-Language", oversizedLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return 422 when Accept-Language exceeds 100 characters", function() {
                expect(response.statusCode).to.equal(422);
            });
        });
    });
});
