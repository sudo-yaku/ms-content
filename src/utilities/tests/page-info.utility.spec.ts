import { TridionComponentLinkQueryResponseModel } from "@udx-node/tridion-connector";
import { expect } from "chai";
import { PageInfoDynamicPresentationNotFoundError } from "../../errors";
import { PageInfoDynamicPresentationLogicModel } from "../../models/logic/page-info-dynamic-presentation.logic.model";
import { PageInfoResourceEntryLogicModel } from "../../models/logic/page-info-resource-entry.logic.model";
import { TridionComponentPresentationLogicModel } from "../../models/logic/tridion-component-presentation.logic.model";
import { PageInfoMockUtility } from "../../test-utilities/mocks/page-info.mock.utility";
import { PageInfoUtility } from "../page-info.utility";

/**
 * Builds a resources page component presentation holding the supplied resources.
 *
 * @param resources the resources to embed
 * @param componentId the component tcm id
 * @returns the Tridion component presentation
 */
function resourcePresentation(
    resources: Array<{ key?: unknown; value?: unknown; linkedId?: string }>,
    componentId = "tcm:58-1"
): TridionComponentPresentationLogicModel {
    // Cast because the malformed-input contexts deliberately supply non-string keys and values.
    return {
        component: {
            id: componentId,
            fields: {
                resource: {
                    embeddedValues: resources.map((resource) => ({
                        key: { values: [resource.key] },
                        value: {
                            values: [resource.value],
                            linkedComponentValues: resource.linkedId ? [{ id: resource.linkedId }] : []
                        }
                    }))
                }
            }
        }
    } as TridionComponentPresentationLogicModel;
}

/**
 * Builds a dynamic component presentation entry for a resources page.
 *
 * @param componentId the component tcm id
 * @param templateId the component template tcm id
 * @returns the Tridion component presentation
 */
function dynamicPresentation(componentId?: string, templateId?: string): TridionComponentPresentationLogicModel {
    return {
        component: { id: componentId, fields: {} },
        componentTemplate: { id: templateId },
        isDynamic: true
    } as TridionComponentPresentationLogicModel;
}

describe("[Utility] PageInfoUtility", function() {
    describe("[Method] collectDynamicPresentations", function() {
        context("[Success] Sanity Test", function() {
            let result: PageInfoDynamicPresentationLogicModel[];

            before(function() {
                result = PageInfoUtility.collectDynamicPresentations(PageInfoMockUtility.resourcesPage());
            });

            it("should return the component and template ids of the dynamic presentation", function() {
                expect(result).to.deep.equal([{
                    componentTcmId: "tcm:58-27805",
                    componentId: 27805,
                    templateId: 27641
                }]);
            });
        });

        context("[Success] Static Presentations Only", function() {
            let result: PageInfoDynamicPresentationLogicModel[];

            before(function() {
                result = PageInfoUtility.collectDynamicPresentations({
                    componentPresentations: [resourcePresentation([{ key: "txtClose", value: "Close" }])]
                });
            });

            it("should return an empty array", function() {
                expect(result).to.deep.equal([]);
            });
        });

        context("[Failure] Unparsable Component Or Template Id", function() {
            let thrown: unknown;

            before(function() {
                try {
                    PageInfoUtility.collectDynamicPresentations({
                        componentPresentations: [dynamicPresentation("not-a-tcm-id", "tcm:58-2-32")]
                    });
                } catch (error) {
                    thrown = error;
                }
            });

            it("should fail instead of silently omitting the presentation", function() {
                expect(thrown).to.exist;
            });
        });

        context("[Success] Undefined Parsed Page", function() {
            let result: PageInfoDynamicPresentationLogicModel[];

            before(function() {
                result = PageInfoUtility.collectDynamicPresentations(undefined);
            });

            it("should return an empty array", function() {
                expect(result).to.deep.equal([]);
            });
        });
    });

    describe("[Method] extractResources", function() {
        context("[Success] Sanity Test", function() {
            let result: PageInfoResourceEntryLogicModel[];

            before(function() {
                result = PageInfoUtility.extractResources({
                    componentPresentations: [
                        resourcePresentation([{ key: "txtSearch", value: "Search" }]),
                        resourcePresentation([{ key: "txtClose", value: "Close" }])
                    ]
                });
            });

            it("should return the resources in page order", function() {
                expect(result).to.satisfy((entries: PageInfoResourceEntryLogicModel[]) => entries.every(
                    (entry) => entry instanceof PageInfoResourceEntryLogicModel
                ));
                expect(result.map(({ key, value }) => ({ key, value }))).to.deep.equal([
                    { key: "txtSearch", value: "Search" },
                    { key: "txtClose", value: "Close" }
                ]);
            });
        });

        context("[Success] Dynamic Resources Are Spliced In Page Position", function() {
            let result: PageInfoResourceEntryLogicModel[];

            before(function() {
                result = PageInfoUtility.extractResources(PageInfoMockUtility.resourcesPage(), {
                    "tcm:58-27805": PageInfoMockUtility.dynamicPresentation()
                });
            });

            it("should emit the dynamic resources at the dynamic presentation's position", function() {
                expect(result.map((entry) => entry.key)).to.deep.equal([
                    "growlBody",
                    "txtLanguageSelector",
                    "lnkFilteredListDetail1",
                    "lnk404Page",
                    "ER1",
                    "ER2"
                ]);
            });

            it("should mark the linked resources with their component item ids", function() {
                expect(result[2].key).to.equal("lnkFilteredListDetail1");
                expect(result[2].linkedItemId).to.equal(23965);
                expect(result[3].key).to.equal("lnk404Page");
                expect(result[3].linkedItemId).to.equal(23620);
            });
        });

        context("[Failure] Dynamic Presentation Content Missing", function() {
            let thrown: unknown;

            before(function() {
                try {
                    PageInfoUtility.extractResources(PageInfoMockUtility.resourcesPage());
                } catch (error) {
                    thrown = error;
                }
            });

            it("should identify the missing dynamic component presentation", function() {
                expect(thrown).to.be.instanceof(PageInfoDynamicPresentationNotFoundError);
                expect((thrown as PageInfoDynamicPresentationNotFoundError).componentTcmId).to.equal("tcm:58-27805");
            });
        });

        context("[Success] Malformed Entries Are Skipped Individually", function() {
            let result: PageInfoResourceEntryLogicModel[];

            before(function() {
                result = PageInfoUtility.extractResources({
                    componentPresentations: [
                        resourcePresentation([
                            { key: undefined, value: "Orphaned" },
                            { key: "", value: "Orphaned" },
                            { key: "txtNoValue", value: undefined },
                            { key: "txtNullValue", value: null },
                            { key: "txtValid", value: "Valid" }
                        ])
                    ]
                });
            });

            it("should keep only the well formed entry", function() {
                expect(result.map(({ key, value }) => ({ key, value }))).to.deep.equal([
                    { key: "txtValid", value: "Valid" }
                ]);
            });
        });

        context("[Success] Empty String Values Are Preserved", function() {
            let result: PageInfoResourceEntryLogicModel[];

            before(function() {
                result = PageInfoUtility.extractResources({
                    componentPresentations: [resourcePresentation([{ key: "txtEmpty", value: "" }])]
                });
            });

            it("should keep the empty value rather than dropping the key", function() {
                expect(result.map(({ key, value }) => ({ key, value }))).to.deep.equal([
                    { key: "txtEmpty", value: "" }
                ]);
            });
        });

        context("[Success] Presentation Has No Resource Field", function() {
            let result: PageInfoResourceEntryLogicModel[];

            before(function() {
                result = PageInfoUtility.extractResources({
                    componentPresentations: [
                        { component: { id: "tcm:58-1", fields: {} }, isDynamic: false },
                        resourcePresentation([{ key: "txtClose", value: "Close" }])
                    ]
                });
            });

            it("should skip the presentation without resources", function() {
                expect(result.map(({ key, value }) => ({ key, value }))).to.deep.equal([
                    { key: "txtClose", value: "Close" }
                ]);
            });
        });

        context("[Failure] Dynamic Presentation Has No Component Id", function() {
            let thrown: unknown;

            before(function() {
                try {
                    PageInfoUtility.extractResources({
                        componentPresentations: [
                            dynamicPresentation(undefined, "tcm:58-2-32"),
                            resourcePresentation([{ key: "txtClose", value: "Close" }])
                        ]
                    });
                } catch (error) {
                    thrown = error;
                }
            });

            it("should fail instead of silently omitting the presentation", function() {
                expect(thrown).to.be.instanceof(PageInfoDynamicPresentationNotFoundError);
            });
        });

        context("[Success] Undefined Parsed Page", function() {
            let result: PageInfoResourceEntryLogicModel[];

            before(function() {
                result = PageInfoUtility.extractResources(undefined);
            });

            it("should return an empty array", function() {
                expect(result).to.deep.equal([]);
            });
        });
    });

    describe("[Method] collectLinkedItemIds", function() {
        context("[Success] Sanity Test", function() {
            let result: number[];

            before(function() {
                result = PageInfoUtility.collectLinkedItemIds([
                    { key: "txtSearch", value: "Search" },
                    { key: "lnkOne", linkedItemId: 23965 },
                    { key: "lnkTwo", linkedItemId: 23620 },
                    { key: "lnkDuplicate", linkedItemId: 23965 }
                ]);
            });

            it("should return the distinct linked item ids", function() {
                expect(result).to.deep.equal([23965, 23620]);
            });
        });

        context("[Success] No Linked Resources", function() {
            let result: number[];

            before(function() {
                result = PageInfoUtility.collectLinkedItemIds([{ key: "txtSearch", value: "Search" }]);
            });

            it("should return an empty array", function() {
                expect(result).to.deep.equal([]);
            });
        });
    });

    describe("[Method] buildResourceList", function() {
        context("[Success] Legacy Parity", function() {
            let result: Record<string, string | null>;

            before(function() {
                const entries = PageInfoUtility.extractResources(PageInfoMockUtility.resourcesPage(), {
                    "tcm:58-27805": PageInfoMockUtility.dynamicPresentation()
                });

                // Both linked components are unpublished in QA, so Tridion returns no url for each.
                const componentLinks = {
                    component23965: { itemId: 23965 },
                    component23620: { itemId: 23620 }
                } as TridionComponentLinkQueryResponseModel;

                result = PageInfoUtility.buildResourceList(entries, componentLinks);
            });

            it("should match the legacy ResourceList values", function() {
                expect(result).to.deep.equal(PageInfoMockUtility.expectedResourceList());
            });

            it("should match the legacy ResourceList key order", function() {
                expect(Object.keys(result)).to.deep.equal(Object.keys(PageInfoMockUtility.expectedResourceList()));
            });
        });

        context("[Success] Resolves Linked Resources To Urls", function() {
            let result: Record<string, string | null>;

            before(function() {
                result = PageInfoUtility.buildResourceList(
                    [
                        { key: "txtSearch", value: "Search" },
                        { key: "lnkOne", linkedItemId: 23965 }
                    ],
                    { component23965: { itemId: 23965, url: "/uor/en/us/resolved" } }
                );
            });

            it("should replace the linked resource with its resolved url", function() {
                expect(result).to.deep.equal({ txtSearch: "Search", lnkOne: "/uor/en/us/resolved" });
            });
        });

        context("[Success] Unresolved Links Become Null", function() {
            let result: Record<string, string | null>;

            before(function() {
                result = PageInfoUtility.buildResourceList(
                    [
                        { key: "lnkMissingEntry", linkedItemId: 1 },
                        { key: "lnkNullUrl", linkedItemId: 2 }
                    ],
                    { component2: { itemId: 2 } }
                );
            });

            it("should preserve null verbatim for both misses", function() {
                expect(result).to.deep.equal({ lnkMissingEntry: null, lnkNullUrl: null });
            });
        });

        context("[Success] Duplicate Keys", function() {
            let result: Record<string, string | null>;

            before(function() {
                result = PageInfoUtility.buildResourceList([
                    { key: "txtSearch", value: "First" },
                    { key: "txtSearch", value: "Second" }
                ]);
            });

            it("should let the later value win", function() {
                expect(result).to.deep.equal({ txtSearch: "Second" });
            });
        });

        context("[Success] Entry Without A Value Or Link", function() {
            let result: Record<string, string | null>;

            before(function() {
                result = PageInfoUtility.buildResourceList([{ key: "txtMissing" }]);
            });

            it("should emit null", function() {
                expect(result).to.deep.equal({ txtMissing: null });
            });
        });

        context("[Success] No Entries", function() {
            let result: Record<string, string | null>;

            before(function() {
                result = PageInfoUtility.buildResourceList([]);
            });

            it("should return an empty object", function() {
                expect(result).to.deep.equal({});
            });
        });
    });
});
