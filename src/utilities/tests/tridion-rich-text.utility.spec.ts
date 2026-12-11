import { expect } from "chai";
import { TridionRichTextUtility } from "../tridion-rich-text.utility";

describe("[Utility] TridionRichTextUtility", function() {
    describe("[Method] stripRedundantNamespace", function() {
        context("[Success] Replaces A Single Namespace Declaration With A Single Space", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.stripRedundantNamespace(
                    "<span xmlns=\"http://www.w3.org/1999/xhtml\" style=\"color: red;\">Text</span>"
                );
            });

            it("should have left the original leading space and added one more, like the REST response", function() {
                expect(response).to.equal("<span   style=\"color: red;\">Text</span>");
            });
        });

        context("[Success] Replaces Every Occurrence Of The Namespace Declaration In One String", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.stripRedundantNamespace(
                    "Take a photo with Thing One<sup xmlns=\"http://www.w3.org/1999/xhtml\">\u2122</sup> and Thing " +
                        "Two<sup xmlns=\"http://www.w3.org/1999/xhtml\">\u2122</sup>, spot strange and interesting " +
                        "creatures on Caro-Seuss-el<sup xmlns=\"http://www.w3.org/1999/xhtml\">\u2122</sup>."
                );
            });

            it("should have replaced every occurrence, producing the double-space artifact", function() {
                expect(response).to.equal(
                    "Take a photo with Thing One<sup  >\u2122</sup> and Thing Two<sup  >\u2122</sup>, spot strange and " +
                        "interesting creatures on Caro-Seuss-el<sup  >\u2122</sup>."
                );
            });
        });

        context("[Success] No-Op When Namespace Is Absent", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.stripRedundantNamespace("<span style=\"color: red;\">Text</span>");
            });

            it("should have returned the value unchanged", function() {
                expect(response).to.equal("<span style=\"color: red;\">Text</span>");
            });
        });

        context("[Success] Cleanly Removes The Namespace Declaration When PreserveSpace Is False", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.stripRedundantNamespace(
                    "<span xmlns=\"http://www.w3.org/1999/xhtml\" style=\"color: red;\">Text</span>",
                    false
                );
            });

            it("should have removed the namespace declaration without leaving a stray space", function() {
                expect(response).to.equal("<span style=\"color: red;\">Text</span>");
            });
        });
    });

    describe("[Method] decodeXmlEntities", function() {
        context("[Success] Decodes Each Of The 7 Mapped Entities", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.decodeXmlEntities("&amp; &lt; &gt; &quot; &apos; &#39; &nbsp;");
            });

            it("should have decoded every entity to its literal character", function() {
                expect(response).to.equal("& < > \" ' '  ");
            });
        });

        context("[Success] Decodes The Real Fast & Furious Diff Case", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.decodeXmlEntities(
                    "Find out more about Universal's newest theme park, Epic Universe. Stay up-to-date about the " +
                        " latest rides, attractions, hotels, &amp; events at Universal Orlando."
                );
            });

            it("should have decoded the ampersand to match the REST literal", function() {
                expect(response).to.equal(
                    "Find out more about Universal's newest theme park, Epic Universe. Stay up-to-date about the " +
                        " latest rides, attractions, hotels, & events at Universal Orlando."
                );
            });
        });

        context("[Success] Preserves Markup Entities While Still Replacing Nbsp", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.decodeXmlEntities(
                    "Say&nbsp;&quot;hello&quot;&nbsp;&lt;p&gt;Text&lt;/p&gt;",
                    true
                );
            });

            it("should have preserved quot, lt, and gt entities and replaced nbsp", function() {
                expect(response).to.equal("Say &quot;hello&quot; &lt;p&gt;Text&lt;/p&gt;");
            });
        });

        context("[Success] Decodes Exactly Once So A Double-Escaped Value Is Not Corrupted", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.decodeXmlEntities("&amp;amp;");
            });

            it("should have reduced the value by a single escaping level, not to a bare ampersand", function() {
                expect(response).to.equal("&amp;");
            });
        });

        context("[Success] No-Op When No Entity Is Present", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.decodeXmlEntities("Universal Orlando Resort");
            });

            it("should have returned the value unchanged", function() {
                expect(response).to.equal("Universal Orlando Resort");
            });
        });
    });

    describe("[Method] normalizeEscapedHtmlTags", function() {
        context("[Success] Normalizes Unicode-Escaped Html Tag Delimiters", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.normalizeEscapedHtmlTags(
                    "\\u003Cp\\u003EStay and save\\u003C/p\\u003E"
                );
            });

            it("should have converted Unicode escapes to literal HTML tags", function() {
                expect(response).to.equal("<p>Stay and save</p>");
            });
        });
    });

    describe("[Method] resolveRichTextLinks", function() {
        context("[Success] Resolves An Anchor And Byte-Matches The REST Response Spacing", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.resolveRichTextLinks(
                    "<br /><a xlink:href=\"tcm:58-127008\" target=\"_self\" " +
                        "xlink:title=\"Theme Park Hours - SEO Page Metadata\" " +
                        "xmlns:xlink=\"http://www.w3.org/1999/xlink\">View Theme Park Hours for Availability\n" +
                        "<br /></a>",
                    { "tcm:58-127008": "/uor/en/us/plan-your-visit/hours-information/park-hours/index.html" }
                );
            });

            it("should have rebuilt the anchor with the fixed 5-space run before href", function() {
                expect(response).to.equal(
                    "<br /><a     href=\"/uor/en/us/plan-your-visit/hours-information/park-hours/index.html\" " +
                        "target=\"_self\">View Theme Park Hours for Availability\n<br /></a>"
                );
            });
        });

        context("[Success] Keeps A Plain Title Attribute When Present", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.resolveRichTextLinks(
                    "<a xlink:href=\"tcm:58-64801\" title=\"UO Home Page\" xlink:title=\"UO Home Page - SEO Page " +
                        "Metadata\" xmlns:xlink=\"http://www.w3.org/1999/xlink\">Florida</a>",
                    { "tcm:58-64801": "/uor/en/us/index.html" }
                );
            });

            it("should have preserved the title attribute ahead of the spacing run", function() {
                expect(response).to.equal(
                    "<a title=\"UO Home Page\"     href=\"/uor/en/us/index.html\" target=\"_self\">Florida</a>"
                );
            });
        });

        context("[Success] Falls Back To The Raw Tcm Id When The Lookup Has No Match", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.resolveRichTextLinks(
                    "<a xlink:href=\"tcm:58-64802\" xmlns:xlink=\"http://www.w3.org/1999/xlink\">Florida</a>"
                );
            });

            it("should have used the raw tcm id as the href so the link still renders", function() {
                expect(response).to.equal("<a     href=\"tcm:58-64802\" target=\"_self\">Florida</a>");
            });
        });

        context("[Success] Strips Namespace Attributes From A Sibling Anchor With No Xlink:href", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.resolveRichTextLinks(
                    "<a xlink:href=\"tcm:58-64801\">Resolvable</a>" +
                        "<a href=\"/already/resolved\" xmlns=\"http://www.w3.org/1999/xhtml\" " +
                        "xmlns:xlink=\"http://www.w3.org/1999/xlink\" xlink:title=\"Asset\">Already Resolved</a>",
                    { "tcm:58-64801": "/uor/en/us/index.html" }
                );
            });

            it("should have left the plain href but stripped the xlink/xmlns:xlink/xlink:title attributes", function() {
                expect(response).to.equal(
                    "<a     href=\"/uor/en/us/index.html\" target=\"_self\">Resolvable</a>" +
                        "<a href=\"/already/resolved\"  >Already Resolved</a>"
                );
            });
        });

        context("[Success] Preserves A Plain Anchor When No Xlink Reference Is Present", function() {
            const value = "<a href=\"/already/resolved\" xmlns=\"http://www.w3.org/1999/xhtml\" " +
                "xmlns:xlink=\"http://www.w3.org/1999/xlink\" xlink:title=\"Asset\">Already Resolved</a>";
            let response: string;
            before(function() {
                response = TridionRichTextUtility.resolveRichTextLinks(value);
            });

            it("should have preserved the anchor and all its attributes unchanged", function() {
                expect(response).to.equal(value);
            });
        });

        context("[Success] No-Op When No Anchor Tag Is Present", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.resolveRichTextLinks("Universal Orlando Resort");
            });

            it("should have returned the value unchanged", function() {
                expect(response).to.equal("Universal Orlando Resort");
            });
        });

        context("[Success] Cleanly Strips A Sibling Anchor's Namespace Attributes When PreserveSpace Is False", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.resolveRichTextLinks(
                    "<a xlink:href=\"tcm:58-64801\">Resolvable</a>" +
                        "<a href=\"/already/resolved\" xmlns=\"http://www.w3.org/1999/xhtml\" " +
                        "xmlns:xlink=\"http://www.w3.org/1999/xlink\" xlink:title=\"Asset\">Already Resolved</a>",
                    { "tcm:58-64801": "/uor/en/us/index.html" },
                    false
                );
            });

            it("should have removed the xhtml namespace with no residual space, for content-labels", function() {
                expect(response).to.equal(
                    "<a     href=\"/uor/en/us/index.html\" target=\"_self\">Resolvable</a>" +
                        "<a href=\"/already/resolved\">Already Resolved</a>"
                );
            });
        });
    });

    describe("[Method] stripImageXlinkAttributes", function() {
        context("[Success] Strips Xlink Attributes From A Real Tridion Image, Byte-Matching The REST Response", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.stripImageXlinkAttributes(
                    "<img xlink:href=\"tcm:91-86145\" title=\"Google Play\" alt=\"Google Play\" " +
                        "style=\"width: 135px; height: 40px;\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" " +
                        "xlink:title=\"universal-google-play-135x40\" " +
                        "src=\"/ush/en/us/files/images/universal-google-play-135x40.png\" />"
                );
            });

            it("should have removed xlink:href entirely and left a 3-space gap for the namespace/title", function() {
                expect(response).to.equal(
                    "<img title=\"Google Play\" alt=\"Google Play\" style=\"width: 135px; height: 40px;\"   " +
                        "src=\"/ush/en/us/files/images/universal-google-play-135x40.png\" />"
                );
            });
        });

        context("[Success] No-Op When The Image Tag Has No Xlink:href", function() {
            let response: string;
            before(function() {
                response = TridionRichTextUtility.stripImageXlinkAttributes(
                    "<img title=\"Already Resolved\" src=\"/already-resolved.png\" />"
                );
            });

            it("should have returned the image tag unchanged", function() {
                expect(response).to.equal("<img title=\"Already Resolved\" src=\"/already-resolved.png\" />");
            });
        });
    });

    describe("[Method] normalize", function() {
        context("[Success] Normalizes Unicode Tags While Preserving Markup Entities", function() {
            let response: unknown;
            before(function() {
                response = TridionRichTextUtility.normalize(
                    "\\u003Cspan xmlns=\"http://www.w3.org/1999/xhtml\"\\u003E" +
                        "Use &quot;Bitstream Vera Sans Mono&quot; &lt;p&gt;Text&lt;/p&gt;" +
                        "\\u003C/span\\u003E",
                    undefined,
                    true,
                    true
                );
            });

            it("should have normalized Unicode tags while preserving quot, lt, and gt entities", function() {
                expect(response).to.equal(
                    "<span  >Use &quot;Bitstream Vera Sans Mono&quot; &lt;p&gt;Text&lt;/p&gt;</span>"
                );
            });
        });

        context("[Success] Chains Namespace Stripping And Entity Decoding", function() {
            let response: unknown;
            before(function() {
                response = TridionRichTextUtility.normalize(
                    "<span xmlns=\"http://www.w3.org/1999/xhtml\">Fast &amp; Furious</span>"
                );
            });

            it("should have applied both normalization steps", function() {
                expect(response).to.equal("<span  >Fast & Furious</span>");
            });
        });

        context("[Success] Resolves Anchors Then Strips The Namespace, Byte-Matching The REST Response", function() {
            let response: unknown;
            before(function() {
                response = TridionRichTextUtility.normalize(
                    "<strong xmlns=\"http://www.w3.org/1999/xhtml\">Get A Head Start To Your Day</strong>" +
                        "<br xmlns=\"http://www.w3.org/1999/xhtml\" />" +
                        "<a xlink:href=\"tcm:58-127008\" target=\"_self\" " +
                        "xmlns:xlink=\"http://www.w3.org/1999/xlink\">View Theme Park Hours</a>",
                    { "tcm:58-127008": "/uor/en/us/plan-your-visit/hours-information/park-hours/index.html" }
                );
            });

            it("should have resolved the anchor and reproduced the legacy double/triple-space artifacts", function() {
                expect(response).to.equal(
                    "<strong  >Get A Head Start To Your Day</strong><br   />" +
                        "<a     href=\"/uor/en/us/plan-your-visit/hours-information/park-hours/index.html\" " +
                        "target=\"_self\">View Theme Park Hours</a>"
                );
            });
        });

        context("[Success] Number Passes Through Unchanged", function() {
            let response: unknown;
            before(function() {
                response = TridionRichTextUtility.normalize(42);
            });

            it("should have returned the number unchanged", function() {
                expect(response).to.equal(42);
            });
        });

        context("[Success] Null Passes Through Unchanged", function() {
            let response: unknown;
            before(function() {
                response = TridionRichTextUtility.normalize(null);
            });

            it("should have returned null", function() {
                expect(response).to.be.null;
            });
        });

        context("[Success] Undefined Passes Through Unchanged", function() {
            let response: unknown;
            before(function() {
                response = TridionRichTextUtility.normalize(undefined);
            });

            it("should have returned undefined", function() {
                expect(response).to.not.exist;
            });
        });

        context("[Success] Object Passes Through Unchanged (Same Reference)", function() {
            const obj = { a: 1 };
            let response: unknown;
            before(function() {
                response = TridionRichTextUtility.normalize(obj);
            });

            it("should have returned the same object reference", function() {
                expect(response).to.equal(obj);
            });
        });

        context("[Success] Array Passes Through Unchanged (Same Reference)", function() {
            const arr = [1, 2];
            let response: unknown;
            before(function() {
                response = TridionRichTextUtility.normalize(arr);
            });

            it("should have returned the same array reference", function() {
                expect(response).to.equal(arr);
            });
        });

        context("[Success] Plain Url-Shaped String Passes Through Unchanged", function() {
            let response: unknown;
            before(function() {
                response = TridionRichTextUtility.normalize("https://cdn.example.com/images/news.jpg?a=1&b=2");
            });

            it("should have returned the url unchanged since it has no entity or xmlns markers", function() {
                expect(response).to.equal("https://cdn.example.com/images/news.jpg?a=1&b=2");
            });
        });
    });
});
