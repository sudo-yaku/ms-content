import { expect } from "chai";
import { FormattedSitesLogicModel } from "../../models/logic";
import { PageResourceUtility } from "../page-resource.utility";

describe("[Utility] PageResourceUtility", function() {
    describe("[Method] formatSites", function() {
        context("[Success] it parses the xml and returns the sites", function() {
            let response: FormattedSitesLogicModel;
            before(function() {
                response = PageResourceUtility.formatSites(`<sites lastUpdated=\"2/20/2026 5:22:14 PM\">
                    <site id=\"tcm:0-58-1\" title=\"060 UO.com Website (EN-US)\" url=\"/uor/en/us\" />
                    <site id=\"tcm:0-72-1\" title=\"060 UO.com Website (US Domestic Spanish)\" url=\"/uor/es/us\" />
                    <site id=\"tcm:0-104-1\" title=\"060 UO.com Website (PT-BR)\" url=\"/uor/pt/br\" />
                    <site id=\"tcm:0-132-1\" title=\"060 UO.com Website (UK EN-GB)\" url=\"/uor/en/gb\" />
                </sites>`);
            });

            it("should return an object that has four sites", function() {
                expect(response).to.deep.equal({
                    sites: {
                        "@lastUpdated": "2/20/2026 5:22:14 PM",
                        "site": [
                            {
                                "@id": "tcm:0-58-1",
                                "@title": "060 UO.com Website (EN-US)",
                                "@url": "/uor/en/us"
                            },
                            {
                                "@id": "tcm:0-72-1",
                                "@title": "060 UO.com Website (US Domestic Spanish)",
                                "@url": "/uor/es/us"
                            },
                            {
                                "@id": "tcm:0-104-1",
                                "@title": "060 UO.com Website (PT-BR)",
                                "@url": "/uor/pt/br"
                            },
                            {
                                "@id": "tcm:0-132-1",
                                "@title": "060 UO.com Website (UK EN-GB)",
                                "@url": "/uor/en/gb"
                            }
                        ]
                    }
                });
            });
        });

        context("[Success] sites without lastUpdated retain their attributes", function() {
            let response: FormattedSitesLogicModel;
            before(function() {
                response = PageResourceUtility.formatSites(
                    "<sites><site id=\"tcm:0-58-1\" title=\"060 UO.com Website (EN-US)\" url=\"/uor/en/us\" /></sites>"
                );
            });

            it("should return the site with an empty lastUpdated value", function() {
                expect(response).to.deep.equal({
                    sites: {
                        "@lastUpdated": "",
                        "site": [{
                            "@id": "tcm:0-58-1",
                            "@title": "060 UO.com Website (EN-US)",
                            "@url": "/uor/en/us"
                        }]
                    }
                });
            });
        });

        context("[Success] there is no xml data and an empty site array is returned", function() {
            let response: FormattedSitesLogicModel;
            before(function() {
                // @ts-expect-error: forced type error for test coverage
                response = PageResourceUtility.formatSites(5032);
            });
            it("should return a blank response", function() {
                expect(response).to.deep.equal({
                    sites: {
                        "@lastUpdated": "",
                        "site": []
                    }
                });
            });
        });

        context("[Success] there is xml, but there are no site matches", function() {
            let response: FormattedSitesLogicModel;
            before(function() {
                response = PageResourceUtility.formatSites("<notSites></notSites>");
            });
            it("should return a blank response", function() {
                expect(response).to.deep.equal({
                    sites: {
                        "@lastUpdated": "",
                        "site": []
                    }
                });
            });
        });

        context("[Success] there is a match, it has some sites, but not all are filled correctly", function() {
            let response: FormattedSitesLogicModel;
            before(function() {
                response = PageResourceUtility.formatSites(`<sites lastUpdated=\"2/20/2026 5:22:14 PM\">
                    <site id=\"tcm:0-58-1\" title=\"060 UO.com Website (EN-US)\" url=\"/uor/en/us\" />
                    <site title=\"060 UO.com Website (US Domestic Spanish)\" url=\"/uor/es/us\" />
                    <site id=\"tcm:0-104-1\" title=\"060 UO.com Website (PT-BR)\" />
                    <site id=\"tcm:0-132-1\" url=\"/uor/en/gb\" />
                </sites>`);
            });

            it("should return an object that has one sites", function() {
                expect(response).to.deep.equal({
                    sites: {
                        "@lastUpdated": "2/20/2026 5:22:14 PM",
                        "site": [
                            {
                                "@id": "tcm:0-58-1",
                                "@title": "060 UO.com Website (EN-US)",
                                "@url": "/uor/en/us"
                            }
                        ]
                    }
                });
            });
        });
    });
});
