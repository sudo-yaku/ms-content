import { expect } from "chai";
import sinon, { SinonStub } from "sinon";
import { env } from "../../env";
import { ContentLabelLogicModel } from "../../models/logic/content-label.logic.model";
import { ContentLogicModel } from "../../models/logic/content.logic.model";
import { ResortAreaCodeConfigLogicModel } from "../../models/logic/resort-area-code-config.logic.model";
import {
    LogicMockUtility
} from "../../test-utilities/mocks/logic.mock.utility";
import { UrlReplaceUtility } from "../url-replace.utility";

describe("[Utility] UrlReplaceUtility", function() {
    describe("[Method] updateTridionUrls", function() {
        let urlKeySuffixesStub: SinonStub;

        before(function() {
            urlKeySuffixesStub = sinon.stub(env.tridion, "urlKeySuffixes");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Sanity Test", function() {
            let resortAreaCode: ResortAreaCodeConfigLogicModel;
            let tridionContent: ContentLogicModel[];
            let attemptedLanguage: string;

            let response: ContentLogicModel[];
            let errorResponse: unknown;
            before(function() {
                resortAreaCode = LogicMockUtility.resortAreaCodeConfigLogicModel();
                tridionContent = [LogicMockUtility.contentLogicModel({
                    data: {
                        test: [
                            {
                                test: 1
                            }
                        ],
                        url: "https://example.com/test"
                    }
                })];
                attemptedLanguage = "en-US";
                urlKeySuffixesStub.value(["url", "link", "cta", "destination"]);

                try {
                    response = UrlReplaceUtility.updateTridionUrls(
                        resortAreaCode,
                        tridionContent,
                        attemptedLanguage
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have returned the correct array", function() {
                expect(response).to.exist;
            });

            it("should not have throw an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Success] Accept Language Is Empty", function() {
            let resortAreaCode: ResortAreaCodeConfigLogicModel;
            let tridionContent: ContentLogicModel[];
            let attemptedLanguage: string;

            let response: ContentLogicModel[];
            let errorResponse: unknown;
            before(function() {
                resortAreaCode = LogicMockUtility.resortAreaCodeConfigLogicModel();
                tridionContent = [LogicMockUtility.contentLogicModel({
                    data: {
                        test: [
                            {
                                test: 1
                            }
                        ],
                        url: "https://example.com/test"
                    }
                })];
                attemptedLanguage = "";
                urlKeySuffixesStub.value(["url", "link", "cta", "destination"]);

                try {
                    response = UrlReplaceUtility.updateTridionUrls(
                        resortAreaCode,
                        tridionContent,
                        attemptedLanguage
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have returned the correct array", function() {
                expect(response).to.exist;
            });

            it("should not have throw an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });
    });

    describe("[Method] updateContentMultimediaUrls", function() {
        after(function() {
            sinon.restore();
        });

        context("[Success] Sanity Test", function() {
            let resortAreaCode: ResortAreaCodeConfigLogicModel;
            let tridionContent: ContentLogicModel[];

            let response: ContentLogicModel[];
            let errorResponse: unknown;
            before(function() {
                resortAreaCode = LogicMockUtility.resortAreaCodeConfigLogicModel();
                tridionContent = [LogicMockUtility.contentLogicModel({
                    data: {
                        test: [
                            {
                                test: 1
                            }
                        ],
                        url: "https://example.com/test"
                    }
                })];

                try {
                    response = UrlReplaceUtility.updateContentMultimediaUrls(
                        resortAreaCode,
                        tridionContent
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have returned the correct array", function() {
                expect(response).to.exist;
            });

            it("should not have throw an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Success] With Extension", function() {
            let resortAreaCode: ResortAreaCodeConfigLogicModel;
            let tridionContent: ContentLogicModel[];

            let response: ContentLogicModel[];
            let errorResponse: unknown;
            before(function() {
                resortAreaCode = LogicMockUtility.resortAreaCodeConfigLogicModel();
                tridionContent = [LogicMockUtility.contentLogicModel({
                    data: {
                        test: [
                            {
                                test: 1
                            }
                        ],
                        url: "/something.jpg"
                    }
                })];

                try {
                    response = UrlReplaceUtility.updateContentMultimediaUrls(
                        resortAreaCode,
                        tridionContent
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have returned the correct array", function() {
                expect(response).to.exist;
            });

            it("should not have throw an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });
    });

    describe("[Method] updateLabelsMultimediaUrls", function() {
        after(function() {
            sinon.restore();
        });

        context("[Success] Sanity Test", function() {
            let resortAreaCode: ResortAreaCodeConfigLogicModel;
            let tridionLabels: ContentLabelLogicModel;

            let response: ContentLabelLogicModel;
            let errorResponse: unknown;
            before(function() {
                resortAreaCode = LogicMockUtility.resortAreaCodeConfigLogicModel();
                tridionLabels = LogicMockUtility.contentLabelLogicModel({
                    elements: {
                        test: "https://example.com/test"
                    }
                });

                try {
                    response = UrlReplaceUtility.updateLabelsMultimediaUrls(
                        resortAreaCode,
                        tridionLabels
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have returned the correct object", function() {
                expect(response).to.exist;
            });

            it("should not have throw an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });
    });
});
