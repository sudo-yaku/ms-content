import { TridionComponentPresentationLogicModel } from "../../models/logic/tridion-component-presentation.logic.model";
import { TridionPageLogicModel } from "../../models/logic/tridion-page.logic.model";
import { TridionPageLogicModelsMockUtility } from "./tridion-page-logic-models.mock.utility";

/**
 * Pageinfo fixtures captured from the QA UOR en-us `/uor/en/us/system/resources.html` page.
 *
 * The shapes are verbatim Tridion GraphQL output and only the resource count is reduced. Expected
 * values come from the legacy ProxyService response, so these assert real parity rather than
 * restating the transform.
 */
export class PageInfoMockUtility {
    /**
     * A resources page holding plain resources, linked resources, a dynamic presentation, and a
     * presentation carrying no `Resource` field.
     *
     * @returns the parsed Tridion resources page
     */
    public static resourcesPage(): TridionPageLogicModel {
        return TridionPageLogicModelsMockUtility.tridionPageLogicModel({
            componentPresentationsParams: [
                {
                    componentParams: {
                        id: "tcm:58-23004",
                        fieldsParams: {
                            resourceParams: {
                                embeddedValues: [
                                    {
                                        keyParams: { values: ["growlBody"] },
                                        valueParams: {
                                            values: [
                                                "We and our partners use cookies on this site to improve our service, perform analytics, "
                                                    + "personalize advertising, measure advertising performance, and remember website preferences. "
                                                    + "By using the site, you consent to these cookies. For more information on cookies including "
                                                    + "how to manage your consent visit our <a "
                                                    + "href=\"https://www.nbcuniversal.com/privacy/cookies\" target=\"_blank\">cookie policy</a>."
                                            ]
                                        }
                                    },
                                    {
                                        keyParams: { values: ["txtLanguageSelector"] },
                                        valueParams: { values: ["Language"] }
                                    }
                                ]
                            }
                        }
                    }
                },
                {
                    componentParams: {
                        id: "tcm:58-23008",
                        fieldsParams: {
                            resourceParams: {
                                embeddedValues: [
                                    {
                                        keyParams: { values: ["lnkFilteredListDetail1"] },
                                        valueParams: {
                                            values: ["tcm:58-23965"],
                                            linkedComponentValues: [{ id: "tcm:58-23965" }]
                                        }
                                    },
                                    {
                                        keyParams: { values: ["lnk404Page"] },
                                        valueParams: {
                                            values: ["tcm:58-23620"],
                                            linkedComponentValues: [{ id: "tcm:58-23620" }]
                                        }
                                    }
                                ]
                            }
                        }
                    }
                },
                {
                    componentParams: { id: "tcm:58-27805" },
                    isDynamic: true,
                    componentTemplateParams: { id: "tcm:58-27641-32" }
                },
                {
                    componentParams: { id: "tcm:58-28706" }
                }
            ]
        });
    }

    /**
     * The separately fetched content for the page's dynamic component presentation.
     *
     * @returns the parsed Tridion component presentation content
     */
    public static dynamicPresentation(): TridionComponentPresentationLogicModel {
        return TridionPageLogicModelsMockUtility.tridionComponentPresentationLogicModel({
            componentParams: {
                id: "tcm:58-27805",
                fieldsParams: {
                    resourceParams: {
                        embeddedValues: [
                            {
                                keyParams: { values: ["ER1"] },
                                valueParams: {
                                    values: [
                                        "Sorry, this field contains invalid characters. Please refrain from using any numeric or special "
                                            + "characters in this field."
                                    ]
                                }
                            },
                            {
                                keyParams: { values: ["ER2"] },
                                valueParams: {
                                    values: [
                                        "Sorry, this field contains invalid characters. Please refrain from using any numeric or special "
                                            + "characters in this field."
                                    ]
                                }
                            }
                        ]
                    }
                }
            }
        });
    }

    /**
     * The `ResourceList` slice the legacy ProxyService returns for the same resources.
     *
     * @returns the expected flat resource map
     */
    public static expectedResourceList(): Record<string, string | null> {
        return {
            growlBody: "We and our partners use cookies on this site to improve our service, perform analytics, personalize advertising, measure "
                + "advertising performance, and remember website preferences. By using the site, you consent to these cookies. For more information "
                + "on cookies including how to manage your consent visit our <a href=\"https://www.nbcuniversal.com/privacy/cookies\" "
                + "target=\"_blank\">cookie policy</a>.",
            txtLanguageSelector: "Language",
            lnkFilteredListDetail1: null,
            lnk404Page: null,
            ER1: "Sorry, this field contains invalid characters. Please refrain from using any numeric or special characters in this field.",
            ER2: "Sorry, this field contains invalid characters. Please refrain from using any numeric or special characters in this field."
        };
    }
}
