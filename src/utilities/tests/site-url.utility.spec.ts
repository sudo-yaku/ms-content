import { ContentResortAreaCodeEnum } from "@udx-node/ms-content-connector";
import { expect } from "chai";
import { SiteUrlUtility } from "../site-url.utility";

describe("[Utility] SiteUrlUtility", function() {
    describe("[Method] buildSiteUrl", function() {
        context("[Success] Uses The Normalized Mobile Path", function() {
            let response: string;

            before(function() {
                response = SiteUrlUtility.buildSiteUrl(
                    "HTTP://www.universalstudioshollywood.com/",
                    ContentResortAreaCodeEnum.USH,
                    "EN/US",
                    "mobile",
                    "/MobileUSH"
                );
            });

            it("should replace the resort segment with the mobile path", function() {
                expect(response).to.equal("https://www.universalstudioshollywood.com/mobileush/en/us");
            });
        });

        context("[Success] Mobile Publication Without A Mobile Path", function() {
            let response: string;

            before(function() {
                response = SiteUrlUtility.buildSiteUrl(
                    "www.universalstudioshollywood.com",
                    ContentResortAreaCodeEnum.USH,
                    "en/US",
                    "mobile"
                );
            });

            it("should fall back to the resort segment", function() {
                expect(response).to.equal("https://www.universalstudioshollywood.com/ush/en/us");
            });
        });

        context("[Success] Non Mobile Publication Ignores The Mobile Path", function() {
            let response: string;

            before(function() {
                response = SiteUrlUtility.buildSiteUrl(
                    "www.universalstudioshollywood.com",
                    ContentResortAreaCodeEnum.USH,
                    "en/US",
                    "web",
                    "mobileush"
                );
            });

            it("should keep the resort segment", function() {
                expect(response).to.equal("https://www.universalstudioshollywood.com/ush/en/us");
            });
        });

        context("[Success] Sanity Test", function() {
            let webDomain: string;
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLanguage: string;

            let response: string;
            before(function() {
                webDomain = "www.universalorlando.com";
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLanguage = "en/US";

                response = SiteUrlUtility.buildSiteUrl(webDomain, resortAreaCode, contentLanguage);
            });

            it("should have returned the correct site url", function() {
                expect(response).to.equal("https://www.universalorlando.com/uor/en/us");
            });
        });

        context("[Success] Strips https Scheme And Trailing Slashes", function() {
            let webDomain: string;
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLanguage: string;

            let response: string;
            before(function() {
                webDomain = "https://www.universalorlando.com///";
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLanguage = "en/US";

                response = SiteUrlUtility.buildSiteUrl(webDomain, resortAreaCode, contentLanguage);
            });

            it("should have normalized the web domain", function() {
                expect(response).to.equal("https://www.universalorlando.com/uor/en/us");
            });
        });

        context("[Success] Content Language With Only Language Segment", function() {
            let webDomain: string;
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLanguage: string;

            let response: string;
            before(function() {
                webDomain = "www.universalorlando.com";
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLanguage = "en";

                response = SiteUrlUtility.buildSiteUrl(webDomain, resortAreaCode, contentLanguage);
            });

            it("should have defaulted the country segment", function() {
                expect(response).to.equal("https://www.universalorlando.com/uor/en/");
            });
        });

        context("[Success] Content Language With No Segments", function() {
            let webDomain: string;
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLanguage: string;

            let response: string;
            before(function() {
                webDomain = "www.universalorlando.com";
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLanguage = { split: (): string[] => [] } as unknown as string;

                response = SiteUrlUtility.buildSiteUrl(webDomain, resortAreaCode, contentLanguage);
            });

            it("should have defaulted the language and country segments", function() {
                expect(response).to.equal("https://www.universalorlando.com/uor//");
            });
        });
    });
});
