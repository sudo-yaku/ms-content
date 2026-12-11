import { ResponseHeadersContainer } from "@udx-node/base-server";
import { ContentResortAreaCodeEnum, GetTmContentQueryRequestModel } from "@udx-node/ms-content-connector";
import { TmContentMockUtility } from "@udx-node/ms-content-connector/test-utilities";
import { expect } from "chai";
import sinon, { SinonStub } from "sinon";
import supertest from "supertest";
import { app } from "../../../apps/ms-content/app";
import { EmptyIdsError } from "../../../errors";
import { LogicMockUtility } from "../../../test-utilities/mocks/logic.mock.utility";
import { LanguageUtility } from "../../../utilities/language.utility";
import { SearchTmContentByIdsService } from "../search-tm-content-by-ids.service";
import { TmContentCrudController } from "../tm-content-crud.controller";

const acceptLanguage = "en/US";
const contentLanguage = LanguageUtility.toLanguageCode(acceptLanguage);
const validResortAreaCode = ContentResortAreaCodeEnum.UOR;
const appTest = supertest(app["app"]);

describe("[Controller] TmContentCrudController", function() {
    describe("[GET] searchTmContentByIds /resort-areas/:resortAreaCode/tm-content", function() {
        // Setup Shared Test Variables
        let searchTmContentStub: SinonStub;

        before(function() {
            searchTmContentStub = sinon.stub(SearchTmContentByIdsService, "searchTmContent");
        });

        after(function() {
            sinon.restore();
        });

        context("[200] Success", function() {
            let queryRequest: GetTmContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = TmContentMockUtility.getTMContentQueryRequestModel({
                    ids: ["test-id"]
                });
                searchTmContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/tm-content`)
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

            it("should delegate to SearchTmContentByIdsService.searchTmContent", function() {
                expect(searchTmContentStub.callCount).equals(1);
            });
        });

        context("[200] Success with selectedLanguage fallback to acceptLanguage", function() {
            let queryRequest: GetTmContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = TmContentMockUtility.getTMContentQueryRequestModel({
                    ids: ["test-id"]
                });
                searchTmContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/tm-content`)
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
            let queryRequest: GetTmContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = TmContentMockUtility.getTMContentQueryRequestModel({
                    ids: ["test-id"]
                });
                searchTmContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/tm-content`)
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
            let queryRequest: GetTmContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = TmContentMockUtility.getTMContentQueryRequestModel({
                    ids: ["non-existent-id"]
                });
                searchTmContentStub.resolves([]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/tm-content`)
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
                searchTmContentStub.resolves([]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/tm-content`)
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
                    .get(`/resort-areas/${validResortAreaCode}/tm-content`)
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
                    .get(`/resort-areas/${validResortAreaCode}/tm-content`)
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
                const controller = new TmContentCrudController();
                const responseHeaders = new ResponseHeadersContainer();
                try {
                    await controller.searchTmContentByIds(
                        validResortAreaCode,
                        acceptLanguage,
                        { ids: undefined } as unknown as GetTmContentQueryRequestModel,
                        responseHeaders
                    );
                } catch (error) {
                    caughtError = error;
                }
            });

            it("should throw EmptyIdsError when ids is undefined", function() {
                expect(caughtError).to.be.instanceOf(EmptyIdsError);
            });
        });

        context("[400] Invalid query params", function() {
            let response: any;
            before(async function() {
                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/tm-content`)
                    .set("Accept-Language", acceptLanguage)
                    .query({ ids: ["test-id"], publication_type: "invalid" });
            });

            after(function() {
                sinon.reset();
            });

            it("should return 400 when publication_type is invalid", function() {
                expect(response.statusCode).to.equal(400);
            });

            it("should not delegate to SearchTmContentByIdsService.searchTmContent", function() {
                expect(searchTmContentStub.callCount).equals(0);
            });
        });

        context("[422] Accept-Language header exceeds 100 characters", function() {
            let queryRequest: GetTmContentQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = TmContentMockUtility.getTMContentQueryRequestModel({
                    ids: ["test-id"]
                });
                searchTmContentStub.resolves([LogicMockUtility.contentLogicModel()]);

                const oversizedLanguage = "a".repeat(101);
                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/tm-content`)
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
