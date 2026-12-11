import { expect } from "chai";
import { LanguageUtility } from "../language.utility";

describe("[Utility] LanguageUtility", function() {
    describe("[Method] resolveContentLanguages", function() {
        context("[Success] Sanity Test", function() {
            let acceptLanguage: string;
            let defaultAcceptLanguage: string;

            let response: string[];
            before(function() {
                acceptLanguage = "en-US, fr-FR";
                defaultAcceptLanguage = "en-US";

                response = LanguageUtility.resolveContentLanguages(acceptLanguage, defaultAcceptLanguage);
            });

            it("should have returned the correct array", function() {
                expect(response).to.be.an("array");
                expect(response).to.deep.equal(["en/US", "fr/FR"]);
            });
        });

        context("[Success] Default Not In Accept Language", function() {
            let acceptLanguage: string;
            let defaultAcceptLanguage: string;

            let response: string[];
            before(function() {
                acceptLanguage = "fr";
                defaultAcceptLanguage = "en-US";

                response = LanguageUtility.resolveContentLanguages(acceptLanguage, defaultAcceptLanguage);
            });

            it("should have returned the correct array", function() {
                expect(response).to.be.an("array");
                expect(response).to.deep.equal(["fr/FR", "en/US"]);
            });
        });

        context("[Success] Accept Language Is Empty", function() {
            let acceptLanguage: string;
            let defaultAcceptLanguage: string;

            let response: string[];
            before(function() {
                acceptLanguage = "";
                defaultAcceptLanguage = "en-US";

                response = LanguageUtility.resolveContentLanguages(acceptLanguage, defaultAcceptLanguage);
            });

            it("should have returned the correct array", function() {
                expect(response).to.be.an("array");
                expect(response).to.deep.equal(["en/US"]);
            });
        });
    });

    describe("[Method] toLanguageCode", function() {
        context("[Success] Sanity Test", function() {
            let languageContent: string;
            let response: string;

            before(function() {
                languageContent = "en/US";
                response = LanguageUtility.toLanguageCode(languageContent);
            });

            it("should have returned the correct language code", function() {
                expect(response).to.equal("en-US");
            });
        });
    });
});
