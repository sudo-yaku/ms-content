import { ContentResortAreaCodeEnum } from "@udx-node/ms-content-connector";
import { expect } from "chai";
import { ContentLogicModel } from "../../models/logic/content.logic.model";
import { ResortAreaCodeConfigLogicModel } from "../../models/logic/resort-area-code-config.logic.model";
import { LogicMockUtility } from "../../test-utilities/mocks/logic.mock.utility";
import { ContentResortAreaCodeUtility } from "../content-resort-area-code.utility";

describe("[Utility] ContentResortAreaCodeUtility", function() {
    describe("[Method] resolveResortAreaCodeConfigs", function() {
        context("[Success] Sanity Test", function() {
            let resortAreaCode: string;

            let response: ResortAreaCodeConfigLogicModel | undefined;
            before(function() {
                resortAreaCode = "UOR";

                response = ContentResortAreaCodeUtility.resolveResortAreaCodeConfigs(resortAreaCode);
            });

            it("should have returned a value", function() {
                expect(response).to.exist;
                expect(response?.resortAreaCode).to.equal("UOR");
            });
        });
    });

    describe("[Method] containsSchemaToReplace", function() {
        context("[Success] Sanity Test", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let content: ContentLogicModel[];

            let response: boolean;
            before(function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                content = [
                    LogicMockUtility.contentLogicModel({
                        schema: "MobileCollection"
                    })
                ];

                response = ContentResortAreaCodeUtility.containsSchemaToReplace(resortAreaCode, content);
            });

            it("should have returned true", function() {
                expect(response).to.equal(true);
            });
        });

        context("[Success] Does Not Contain Schema", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let content: ContentLogicModel[];

            let response: boolean;
            before(function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                content = [
                    LogicMockUtility.contentLogicModel({
                        schema: "Other"
                    })
                ];

                response = ContentResortAreaCodeUtility.containsSchemaToReplace(resortAreaCode, content);
            });

            it("should have returned false", function() {
                expect(response).to.equal(false);
            });
        });

        context("[Success] Unknown Resort Area Code", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let content: ContentLogicModel[];

            let response: boolean;
            before(function() {
                resortAreaCode = "FAKE" as unknown as ContentResortAreaCodeEnum;
                content = [
                    LogicMockUtility.contentLogicModel({
                        schema: "Other"
                    })
                ];

                response = ContentResortAreaCodeUtility.containsSchemaToReplace(resortAreaCode, content);
            });

            it("should have returned false", function() {
                expect(response).to.equal(false);
            });
        });
    });

    describe("[Method] includesFullTridionPageMetadata", function() {
        context("[Success] USH", function() {
            let response: boolean;
            before(function() {
                response = ContentResortAreaCodeUtility.includesFullTridionPageMetadata(ContentResortAreaCodeEnum.USH);
            });

            it("should have returned true", function() {
                expect(response).to.equal(true);
            });
        });

        context("[Success] UOR", function() {
            let response: boolean;
            before(function() {
                response = ContentResortAreaCodeUtility.includesFullTridionPageMetadata(ContentResortAreaCodeEnum.UOR);
            });

            it("should have returned false", function() {
                expect(response).to.equal(false);
            });
        });
    });
});
