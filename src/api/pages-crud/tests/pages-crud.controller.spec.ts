import {
    ContentResortAreaCodeEnum, GetPagesQueryRequestModel
} from "@udx-node/ms-content-connector";
import { ContentPagesCrudMockUtility } from "@udx-node/ms-content-connector/test-utilities";
import { expect } from "chai";
import sinon, { SinonStub } from "sinon";
import supertest from "supertest";
import { app } from "../../../apps/ms-content/app";
import { env } from "../../../env";
import { EmptyIdsError } from "../../../errors";
import { LogicMockUtility } from "../../../test-utilities/mocks/logic.mock.utility";
import { PagesCrudController } from "../pages-crud.controller";
import { SearchPagesService } from "../search-pages.service";

const acceptLanguage = "en/US";
const validResortAreaCode = ContentResortAreaCodeEnum.UOR;
const appTest = supertest(app["app"]);

describe("[Controller] PagesCrudController", function() {
    describe("[GET] searchPages /resort-areas/:resortAreaCode/pages", function() {
        // Setup Shared Test Variables
        let searchPagesStub: SinonStub;

        before(function() {
            searchPagesStub = sinon.stub(SearchPagesService, "searchPages");
        });

        after(function() {
            sinon.restore();
        });

        context("[200] Success", function() {
            let queryRequest: GetPagesQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });
                searchPagesStub.resolves([LogicMockUtility.pageLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/pages`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });
        });

        context("[200] Empty string Accept-Language header is treated as absent", function() {
            let queryRequest: GetPagesQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });
                searchPagesStub.resolves([LogicMockUtility.pageLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/pages`)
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

        context("[404] Invalid ids - no pages found", function() {
            let queryRequest: GetPagesQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["non-existent-id"]
                });
                searchPagesStub.resolves([]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/pages`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return 404 when no pages found for given ids", function() {
                expect(response.statusCode).to.equal(404);
            });
        });

        context("[404] Empty ids", function() {
            let response: any;
            before(async function() {
                searchPagesStub.resolves([]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/pages`)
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
                    .get(`/resort-areas/${validResortAreaCode}/pages`)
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
                    .get(`/resort-areas/${validResortAreaCode}/pages`)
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
                const controller = new PagesCrudController();
                try {
                    await controller.searchPages(validResortAreaCode, acceptLanguage, undefined as unknown as GetPagesQueryRequestModel);
                } catch (error_) {
                    caughtError = error_;
                }
            });

            it("should throw EmptyIdsError when ids is undefined", function() {
                expect(caughtError).to.be.instanceOf(EmptyIdsError);
            });
        });

        context("[422] Accept-Language header exceeds 100 characters", function() {
            let queryRequest: GetPagesQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });
                searchPagesStub.resolves([LogicMockUtility.pageLogicModel()]);

                const oversizedLanguage = "a".repeat(101);
                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/pages`)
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
            let searchPagesGraphQlStub: SinonStub;
            let useGraphQlStub: SinonStub;
            let queryRequest: GetPagesQueryRequestModel;
            let response: any;
            before(async function() {
                queryRequest = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });
                useGraphQlStub = sinon.stub(env.featureFlag.useGraphQl, "pages");
                useGraphQlStub.value(true);
                searchPagesGraphQlStub = sinon.stub(SearchPagesService, "searchPagesGraphQl");
                searchPagesGraphQlStub.resolves([LogicMockUtility.pageLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/pages`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                searchPagesGraphQlStub.restore();
                useGraphQlStub.restore();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should call SearchPagesService.searchPagesGraphQl instead of searchPages", function() {
                expect(searchPagesGraphQlStub.callCount).to.equal(1);
                expect(searchPagesStub.callCount).to.equal(0);
            });
        });

    });

    describe("[GET] searchPagesGraphQl /resort-areas/:resortAreaCode/pages-graph-ql", function() {
        let searchPagesGraphQlStub: SinonStub;

        before(function() {
            searchPagesGraphQlStub = sinon.stub(SearchPagesService, "searchPagesGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[200] Success", function() {
            let queryRequest: GetPagesQueryRequestModel;
            let response: Awaited<ReturnType<typeof appTest.get>>;
            before(async function() {
                queryRequest = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });
                searchPagesGraphQlStub.resolves([LogicMockUtility.pageLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/pages-graph-ql`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return response data", function() {
                expect(response.body).to.be.an("array").that.is.not.empty;
            });

            it("should call the GraphQL pages service with trimmed ids", function() {
                expect(searchPagesGraphQlStub.calledOnceWithExactly(validResortAreaCode, acceptLanguage, {
                    ids: ["test-id"],
                    publication_type: undefined
                })).to.equal(true);
            });
        });

        context("[200] Success with whitespace ids filtered and preserved", function() {
            let response: unknown;
            before(async function() {
                const controller = new PagesCrudController();
                const queryRequest = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: [" test-id ", " "]
                });
                searchPagesGraphQlStub.resolves([LogicMockUtility.pageLogicModel()]);

                response = await controller.searchPagesGraphQl(validResortAreaCode, acceptLanguage, queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return response data", function() {
                expect(response).to.be.an("array").that.is.not.empty;
            });

            it("should remove blank ids before calling the service", function() {
                expect(searchPagesGraphQlStub.calledOnceWithExactly(validResortAreaCode, acceptLanguage, {
                    ids: [" test-id "]
                })).to.equal(true);
            });
        });

        context("[200] Empty string Accept-Language header is treated as absent", function() {
            let queryRequest: GetPagesQueryRequestModel;
            let response: Awaited<ReturnType<typeof appTest.get>>;
            before(async function() {
                queryRequest = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });
                searchPagesGraphQlStub.resolves([LogicMockUtility.pageLogicModel()]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/pages-graph-ql`)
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

        context("[404] Invalid ids - no GraphQL pages found", function() {
            let queryRequest: GetPagesQueryRequestModel;
            let response: Awaited<ReturnType<typeof appTest.get>>;
            before(async function() {
                queryRequest = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["non-existent-id"]
                });
                searchPagesGraphQlStub.resolves([]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/pages-graph-ql`)
                    .set("Accept-Language", acceptLanguage)
                    .query(queryRequest);
            });

            after(function() {
                sinon.reset();
            });

            it("should return 404 when no GraphQL pages are found for given ids", function() {
                expect(response.statusCode).to.equal(404);
            });
        });

        context("[404] Empty ids", function() {
            let response: Awaited<ReturnType<typeof appTest.get>>;
            before(async function() {
                searchPagesGraphQlStub.resolves([]);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/pages-graph-ql`)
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
            let response: Awaited<ReturnType<typeof appTest.get>>;
            before(async function() {
                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/pages-graph-ql`)
                    .set("Accept-Language", acceptLanguage)
                    .query({ ids: "" });
            });

            it("should return 404 when ids is empty string", function() {
                expect(response.statusCode).to.equal(404);
            });
        });

        context("[404] Empty ids - ids undefined", function() {
            let caughtError: unknown;

            before(async function() {
                const controller = new PagesCrudController();
                const searchPagesGraphQl = controller.searchPagesGraphQl.bind(controller);
                try {
                    await Reflect.apply(searchPagesGraphQl, undefined, [validResortAreaCode, acceptLanguage, undefined]);
                } catch (error_) {
                    caughtError = error_;
                }
            });

            it("should throw EmptyIdsError when ids is undefined", function() {
                expect(caughtError).to.be.instanceOf(EmptyIdsError);
            });
        });

        context("[422] Accept-Language header exceeds 100 characters", function() {
            let queryRequest: GetPagesQueryRequestModel;
            let response: Awaited<ReturnType<typeof appTest.get>>;
            before(async function() {
                queryRequest = ContentPagesCrudMockUtility.getPagesQueryRequestModel({
                    ids: ["test-id"]
                });
                searchPagesGraphQlStub.resolves([LogicMockUtility.pageLogicModel()]);

                const oversizedLanguage = "a".repeat(101);
                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/pages-graph-ql`)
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
