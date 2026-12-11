import { NotFoundHttpError, UnknownHttpError } from "@udx-node/base-connector";
import { ErrorHandlingUtility } from "@udx-node/error-handling";
import {
    ContentResortAreaCodeEnum,
    GetTmContentQueryRequestModel
} from "@udx-node/ms-content-connector";
import {
    TmContentMockUtility
} from "@udx-node/ms-content-connector/test-utilities";
import {
    TridionContentMockUtility
} from "@udx-node/tridion-connector";
import { expect } from "chai";
import sinon, { SinonStub } from "sinon";
import { ContentTridionAdapter } from "../../../adapters/tridion/content.tridion.adapter";
import { ContentNotFoundError, InvalidResortAreaCodeError } from "../../../errors";
import { logger } from "../../../logger";
import { ContentLogicModel } from "../../../models/logic/content.logic.model";
import { LogicMockUtility } from "../../../test-utilities/mocks/logic.mock.utility";
import { ContentResortAreaCodeUtility } from "../../../utilities/content-resort-area-code.utility";
import { LanguageUtility } from "../../../utilities/language.utility";
import { UrlReplaceUtility } from "../../../utilities/url-replace.utility";
import { SearchTmContentByIdsService } from "../search-tm-content-by-ids.service";

ErrorHandlingUtility.configureUtility(logger, {});

describe("[Service] SearchTmContentByIdsService", function() {
    describe("[Method] searchTmContent", function() {
        // Setup Shared Test Variables
        let resolveResortAreaCodeConfigsStub: SinonStub;
        let resolveContentLanguagesStub: SinonStub;
        let getTMContentByIdsStub: SinonStub;
        let containsSchemaToReplaceStub: SinonStub;
        let updateTridionUrlsStub: SinonStub;
        let updateContentMultimediaUrlsStub: SinonStub;

        before(function() {
            resolveResortAreaCodeConfigsStub = sinon.stub(ContentResortAreaCodeUtility, "resolveResortAreaCodeConfigs");
            resolveContentLanguagesStub = sinon.stub(LanguageUtility, "resolveContentLanguages");
            getTMContentByIdsStub = sinon.stub(ContentTridionAdapter, "getTMContentByIds");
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
            let queryParams: GetTmContentQueryRequestModel;
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = TmContentMockUtility.getTMContentQueryRequestModel();

                const contentResponse = [
                    TridionContentMockUtility.tridionContentResponseModel({ contentId: "tm-discount-dining", schemaRootName: "Discount", data: { title: "Dining discount" } })
                ];
                const contentLogic = [
                    LogicMockUtility.contentLogicModel()
                ];
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage]);
                getTMContentByIdsStub.resolves(contentResponse);
                containsSchemaToReplaceStub.returns(false);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchTmContentByIdsService.searchTmContent(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should map Tridion content fields onto the logic model", function() {
                expect(response).to.exist;
                expect(response).to.have.lengthOf(1);
                expect(response[0].id).to.equal("tm-discount-dining");
                expect(response[0].schema).to.equal("Discount");
                expect(response[0].data).to.deep.equal({ title: "Dining discount" });
                expect(response[0].language).to.equal(acceptLanguage);
            });

            it("should have retrieved the content from the Team Member publication", function() {
                expect(getTMContentByIdsStub.callCount).to.equal(1);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] Resort Area Code Not Valid", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetTmContentQueryRequestModel;
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = TmContentMockUtility.getTMContentQueryRequestModel();

                resolveResortAreaCodeConfigsStub.returns(undefined);
                resolveContentLanguagesStub.returns([acceptLanguage]);

                try {
                    response = await SearchTmContentByIdsService.searchTmContent(resortAreaCode, acceptLanguage, queryParams);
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

            it("should not have called the Team Member adapter", function() {
                expect(getTMContentByIdsStub.callCount).to.equal(0);
            });
        });

        context("[Success] Resolve Multimedia Is True", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetTmContentQueryRequestModel;
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "en/US";
                queryParams = TmContentMockUtility.getTMContentQueryRequestModel({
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
                getTMContentByIdsStub.resolves(contentResponse);
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchTmContentByIdsService.searchTmContent(resortAreaCode, acceptLanguage, queryParams);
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

            it("should have resolved the multimedia urls", function() {
                expect(updateContentMultimediaUrlsStub.callCount).to.equal(1);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] should propagate the last error after trying each language", function() {
            let caughtError: unknown;
            let sourceError: UnknownHttpError;

            after(function() {
                sinon.reset();
            });

            before(async function() {
                const firstError = new UnknownHttpError({ message: "first language failed" });
                sourceError = new UnknownHttpError({ message: "fallback failed" });
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["ja/JP", "en/US"]);
                getTMContentByIdsStub.onFirstCall().rejects(firstError);
                getTMContentByIdsStub.onSecondCall().rejects(sourceError);

                try {
                    await SearchTmContentByIdsService.searchTmContent(
                        ContentResortAreaCodeEnum.UOR, "ja/JP", TmContentMockUtility.getTMContentQueryRequestModel()
                    );
                } catch (error) {
                    caughtError = error;
                }

            });

            it("should verify the result", function() {
                expect(caughtError).to.equal(sourceError);
                expect(getTMContentByIdsStub.callCount).to.equal(2);
                expect(getTMContentByIdsStub.firstCall.args[2]).to.equal("ja/JP");
                expect(getTMContentByIdsStub.secondCall.args[2]).to.equal("en/US");
                expect(updateTridionUrlsStub.called).to.equal(false);
                expect(updateContentMultimediaUrlsStub.called).to.equal(false);
            });
        });

        context("[Failure] should map upstream not found after trying each language", function() {
            let caughtError: unknown;
            after(function() {
                sinon.reset();
            });

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["ja/JP", "en/US"]);
                getTMContentByIdsStub.rejects(new NotFoundHttpError({ message: "content not found" }));

                try {
                    await SearchTmContentByIdsService.searchTmContent(
                        ContentResortAreaCodeEnum.UOR, "ja/JP", TmContentMockUtility.getTMContentQueryRequestModel()
                    );
                } catch (error) {
                    caughtError = error;
                }

            });

            it("should throw ContentNotFoundError after exhausting language fallback", function() {
                expect(caughtError).to.be.instanceOf(ContentNotFoundError);
                expect(getTMContentByIdsStub.callCount).to.equal(2);
            });
        });
        context("[Failure] should propagate an error when only one language is available", function() {
            let caughtError: unknown;
            let sourceError: UnknownHttpError;

            after(function() {
                sinon.reset();
            });

            before(async function() {
                sourceError = new UnknownHttpError({ message: "request failed" });
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                getTMContentByIdsStub.rejects(sourceError);

                try {
                    await SearchTmContentByIdsService.searchTmContent(
                        ContentResortAreaCodeEnum.UOR, "en/US", TmContentMockUtility.getTMContentQueryRequestModel()
                    );
                } catch (error) {
                    caughtError = error;
                }

            });

            it("should verify the result", function() {
                expect(caughtError).to.equal(sourceError);
                expect(getTMContentByIdsStub.callCount).to.equal(1);
            });
        });

        context("[Success] should return empty content without trying the fallback language", function() {
            let response: ContentLogicModel[];

            after(function() {
                sinon.reset();
            });

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["ja/JP", "en/US"]);
                getTMContentByIdsStub.resolves([]);

                response = await SearchTmContentByIdsService.searchTmContent(
                    ContentResortAreaCodeEnum.UOR, "ja/JP", TmContentMockUtility.getTMContentQueryRequestModel()
                );

            });

            it("should verify the result", function() {
                expect(response).to.deep.equal([]);
                expect(getTMContentByIdsStub.callCount).to.equal(1);
            });
        });

        context("[Success] should return empty fallback content without rethrowing an earlier error", function() {
            let response: ContentLogicModel[];

            after(function() {
                sinon.reset();
            });

            before(async function() {
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["ja/JP", "en/US"]);
                getTMContentByIdsStub.onFirstCall().rejects(new UnknownHttpError({ message: "first language failed" }));
                getTMContentByIdsStub.onSecondCall().resolves([]);

                response = await SearchTmContentByIdsService.searchTmContent(
                    ContentResortAreaCodeEnum.UOR, "ja/JP", TmContentMockUtility.getTMContentQueryRequestModel()
                );

            });

            it("should verify the result", function() {
                expect(response).to.deep.equal([]);
                expect(getTMContentByIdsStub.callCount).to.equal(2);
            });
        });

        context("[Success] Tridion Request Retries The Fallback Language", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let acceptLanguage: string;
            let queryParams: GetTmContentQueryRequestModel;
            let response: ContentLogicModel[];
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                acceptLanguage = "ja/JP";
                queryParams = TmContentMockUtility.getTMContentQueryRequestModel();

                const contentResponse = [
                    TridionContentMockUtility.tridionContentResponseModel()
                ];
                const contentLogic = [
                    LogicMockUtility.contentLogicModel()
                ];
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns([acceptLanguage, "en/US"]);
                getTMContentByIdsStub.onFirstCall().throws(new UnknownHttpError({ message: "test error" }));
                getTMContentByIdsStub.onSecondCall().resolves(contentResponse);
                containsSchemaToReplaceStub.returns(false);
                updateTridionUrlsStub.returns(contentLogic);
                updateContentMultimediaUrlsStub.returns(contentLogic);

                try {
                    response = await SearchTmContentByIdsService.searchTmContent(resortAreaCode, acceptLanguage, queryParams);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have retried the fallback language", function() {
                expect(getTMContentByIdsStub.callCount).to.equal(2);
                expect(getTMContentByIdsStub.secondCall.args[2]).to.equal("en/US");
            });

            it("should have set the selected language on the content", function() {
                expect(response[0].language).to.equal("en/US");
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });
    });
});
