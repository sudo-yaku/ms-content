import {
    ContentResortAreaCodeEnum, GetContentLabelsQueryRequestModel
} from "@udx-node/ms-content-connector";
import { ContentLabelsCrudMockUtility } from "@udx-node/ms-content-connector/test-utilities";
import { expect } from "chai";
import sinon, { SinonStub } from "sinon";
import supertest from "supertest";
import { app } from "../../../apps/ms-content/app";
import { env } from "../../../env";
import { LogicMockUtility } from "../../../test-utilities/mocks/logic.mock.utility";
import { LanguageUtility } from "../../../utilities/language.utility";
import { RetrieveContentLabelsService } from "../retrieve-content-labels.service";

const acceptLanguage = "en/US";
const contentLanguage = LanguageUtility.toLanguageCode(acceptLanguage);
const validResortAreaCode = ContentResortAreaCodeEnum.UOR;
const appTest = supertest(app["app"]);

describe("[Controller] ContentLabelsCrudController", function() {
    describe("[GET] retrieveContentLabels /resort-areas/:resortAreaCode/content-labels/:contentLabelsId", function() {
        // Setup Shared Test Variables
        let getContentLabelsStub: SinonStub;

        before(function() {
            getContentLabelsStub = sinon.stub(RetrieveContentLabelsService, "getContentLabels");
        });

        after(function() {
            sinon.restore();
        });

        context("[200] Success", function() {
            let contentLabelsId: string;
            let queryRequest: GetContentLabelsQueryRequestModel;
            let mockLabels: ReturnType<typeof LogicMockUtility.contentLabelLogicModel>;
            let response: any;
            before(async function() {
                contentLabelsId = "test-label-id";
                queryRequest = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();
                mockLabels = LogicMockUtility.contentLabelLogicModel();
                getContentLabelsStub.resolves(mockLabels);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-labels/${contentLabelsId}`)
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

            it("should include the language field in elements", function() {
                expect(response.body.elements).to.have.property("language", contentLanguage);
            });
        });

        context("[200] Success with elements undefined", function() {
            let contentLabelsId: string;
            let response: any;
            before(async function() {
                contentLabelsId = "test-label-id";
                const mockLabels = LogicMockUtility.contentLabelLogicModel();
                mockLabels.elements = undefined;
                getContentLabelsStub.resolves(mockLabels);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-labels/${contentLabelsId}`)
                    .set("Accept-Language", acceptLanguage)
                    .query(ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel());
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should still include the language field in elements", function() {
                expect(response.body.elements).to.have.property("language", contentLanguage);
            });
        });

        context("[200] Success with selectedLanguage fallback to acceptLanguage", function() {
            let contentLabelsId: string;
            let response: any;
            before(async function() {
                contentLabelsId = "test-label-id";
                getContentLabelsStub.resolves(LogicMockUtility.contentLabelLogicModel());

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-labels/${contentLabelsId}`)
                    .set("Accept-Language", acceptLanguage)
                    .query(ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel());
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
            let response: any;
            before(async function() {
                getContentLabelsStub.resolves(LogicMockUtility.contentLabelLogicModel());

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-labels/test-label-id`)
                    .set("Accept-Language", "")
                    .query(ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel());
            });

            after(function() {
                sinon.reset();
            });

            it("should return 200 when Accept-Language is empty string", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return response data when Accept-Language is empty string", function() {
                expect(response.body).to.be.an("object").that.is.not.empty;
            });
        });

        context("[404] Empty content-labels-id", function() {
            let response: any;
            before(async function() {
                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-labels/`)
                    .set("Accept-Language", acceptLanguage)
                    .query(ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel());
            });

            after(function() {
                sinon.reset();
            });

            it("should return 404 when content-labels-id is empty", function() {
                expect(response.statusCode).to.equal(404);
            });
        });

        context("[422] Accept-Language header exceeds 100 characters", function() {
            let response: any;
            before(async function() {
                const oversizedLanguage = "a".repeat(101);
                getContentLabelsStub.resolves(LogicMockUtility.contentLabelLogicModel());

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-labels/test-label-id`)
                    .set("Accept-Language", oversizedLanguage)
                    .query(ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel());
            });

            after(function() {
                sinon.reset();
            });

            it("should return 422 when Accept-Language exceeds 100 characters", function() {
                expect(response.statusCode).to.equal(422);
            });
        });

        context("[200] useGraphQl toggle enabled - routes to GraphQL logic", function() {
            let getContentLabelsGraphQlStub: SinonStub;
            let useGraphQlStub: SinonStub;
            let contentLabelsId: string;
            let response: any;
            before(async function() {
                contentLabelsId = "test-label-id";
                useGraphQlStub = sinon.stub(env.featureFlag.useGraphQl, "labels");
                useGraphQlStub.value(true);
                getContentLabelsGraphQlStub = sinon.stub(RetrieveContentLabelsService, "getContentLabelsGraphQl");
                getContentLabelsGraphQlStub.resolves(LogicMockUtility.contentLabelLogicModel());

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-labels/${contentLabelsId}`)
                    .set("Accept-Language", acceptLanguage)
                    .query(ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel());
            });

            after(function() {
                getContentLabelsGraphQlStub.restore();
                useGraphQlStub.restore();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should call RetrieveContentLabelsService.getContentLabelsGraphQl instead of getContentLabels", function() {
                expect(getContentLabelsGraphQlStub.callCount).to.equal(1);
                expect(getContentLabelsStub.callCount).to.equal(0);
            });
        });

    });

    describe("[GET] retrieveContentLabelsGraphQl /resort-areas/:resortAreaCode/content-labels-graph-ql/:contentLabelsId", function() {
        // Setup Shared Test Variables
        let getContentLabelsGraphQlStub: SinonStub;

        before(function() {
            getContentLabelsGraphQlStub = sinon.stub(RetrieveContentLabelsService, "getContentLabelsGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[200] Success", function() {
            let contentLabelsId: string;
            let queryRequest: GetContentLabelsQueryRequestModel;
            let mockLabels: ReturnType<typeof LogicMockUtility.contentLabelLogicModel>;
            let response: any;
            before(async function() {
                contentLabelsId = "test-label-id";
                queryRequest = ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel();
                mockLabels = LogicMockUtility.contentLabelLogicModel();
                getContentLabelsGraphQlStub.resolves(mockLabels);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-labels-graph-ql/${contentLabelsId}`)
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

            it("should include the language field in elements", function() {
                expect(response.body.elements).to.have.property("language", contentLanguage);
            });

            it("should delegate to RetrieveContentLabelsService.getContentLabelsGraphQl", function() {
                expect(getContentLabelsGraphQlStub.callCount).equals(1);
            });
        });

        context("[200] Success with elements undefined", function() {
            let contentLabelsId: string;
            let response: any;
            before(async function() {
                contentLabelsId = "test-label-id";
                const mockLabels = LogicMockUtility.contentLabelLogicModel();
                mockLabels.elements = undefined;
                getContentLabelsGraphQlStub.resolves(mockLabels);

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-labels-graph-ql/${contentLabelsId}`)
                    .set("Accept-Language", acceptLanguage)
                    .query(ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel());
            });

            after(function() {
                sinon.reset();
            });

            it("should return a 200", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should still include the language field in elements", function() {
                expect(response.body.elements).to.have.property("language", contentLanguage);
            });
        });

        context("[200] Success with selectedLanguage fallback to acceptLanguage", function() {
            let contentLabelsId: string;
            let response: any;
            before(async function() {
                contentLabelsId = "test-label-id";
                getContentLabelsGraphQlStub.resolves(LogicMockUtility.contentLabelLogicModel());

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-labels-graph-ql/${contentLabelsId}`)
                    .set("Accept-Language", acceptLanguage)
                    .query(ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel());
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
            let response: any;
            before(async function() {
                getContentLabelsGraphQlStub.resolves(LogicMockUtility.contentLabelLogicModel());

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-labels-graph-ql/test-label-id`)
                    .set("Accept-Language", "")
                    .query(ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel());
            });

            after(function() {
                sinon.reset();
            });

            it("should return 200 when Accept-Language is empty string", function() {
                expect(response.statusCode).to.equal(200);
            });

            it("should return response data when Accept-Language is empty string", function() {
                expect(response.body).to.be.an("object").that.is.not.empty;
            });
        });

        context("[404] Empty content-labels-id", function() {
            let response: any;
            before(async function() {
                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-labels-graph-ql/`)
                    .set("Accept-Language", acceptLanguage)
                    .query(ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel());
            });

            after(function() {
                sinon.reset();
            });

            it("should return 404 when content-labels-id is empty", function() {
                expect(response.statusCode).to.equal(404);
            });
        });

        context("[422] Accept-Language header exceeds 100 characters", function() {
            let response: any;
            before(async function() {
                const oversizedLanguage = "a".repeat(101);
                getContentLabelsGraphQlStub.resolves(LogicMockUtility.contentLabelLogicModel());

                response = await appTest
                    .get(`/resort-areas/${validResortAreaCode}/content-labels-graph-ql/test-label-id`)
                    .set("Accept-Language", oversizedLanguage)
                    .query(ContentLabelsCrudMockUtility.getContentLabelsQueryRequestModel());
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
