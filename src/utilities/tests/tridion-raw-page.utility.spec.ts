import { expect } from "chai";
import { ComponentPresentationFieldTargetLogicModel } from "../../models/logic/component-presentation-field-target.logic.model";
import { TridionFlattenedFieldsLogicModel } from "../../models/logic/tridion-flattened-fields.logic.model";
import { TridionPageGraphQlResponseLogicModel } from "../../models/logic/tridion-page-graph-ql-response.logic.model";
import { TridionRawPageUtility } from "../tridion-raw-page.utility";

function isRecord(value: unknown): value is TridionFlattenedFieldsLogicModel {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

function arrayOrEmpty(value: unknown): unknown[] {
    return Array.isArray(value) ? value : [];
}

function recordOrEmpty(value: unknown): TridionFlattenedFieldsLogicModel {
    return isRecord(value) ? value : {};
}

interface TestComponentRecord extends TridionFlattenedFieldsLogicModel {
    Fields?: TridionFlattenedFieldsLogicModel;
    MetadataFields?: TridionFlattenedFieldsLogicModel;
    Categories?: unknown[];
}

interface TestComponentTemplateRecord extends TridionFlattenedFieldsLogicModel {
    MetadataFields?: TridionFlattenedFieldsLogicModel;
}

interface TestComponentPresentationRecord extends TridionFlattenedFieldsLogicModel {
    Component?: TestComponentRecord;
    ComponentTemplate?: TestComponentTemplateRecord;
    OrderOnPage?: number;
}

function isComponentPresentationRecord(value: unknown): value is TestComponentPresentationRecord {
    return isRecord(value);
}

function componentPresentationsOrEmpty(response: TridionPageGraphQlResponseLogicModel | undefined): TestComponentPresentationRecord[] {
    return arrayOrEmpty(response?.data.ComponentPresentations).filter(isComponentPresentationRecord);
}

function isLegacyEmptyDefaultObject(value: unknown): boolean {
    if (!isRecord(value)) {
        return value === "" || value === null || (Array.isArray(value) && value.length === 0);
    }

    return Object.values(value).every((nestedValue) => isLegacyEmptyDefaultObject(nestedValue));
}

function expectDeepSubset(actual: unknown, expected: unknown, path = "$root"): Chai.Assertion {
    if (actual === null && (expected === "" || (Array.isArray(expected) && expected.length === 0) || isLegacyEmptyDefaultObject(expected))) {
        return expect(actual);
    }

    if (Array.isArray(expected)) {
        expect(actual, path).to.be.an("array").with.length(expected.length);
        const actualArray = arrayOrEmpty(actual);
        expected.forEach((expectedValue, index) => expectDeepSubset(actualArray[index], expectedValue, `${path}[${index}]`));
        return expect(actual);
    }

    if (isRecord(expected)) {
        expect(actual, path).to.be.an("object");
        for (const [key, expectedValue] of Object.entries(expected)) {
            expectDeepSubset(recordOrEmpty(actual)[key], expectedValue, `${path}.${key}`);
        }
        return expect(actual);
    }

    return expect(actual, path).to.deep.equal(expected);
}

describe("[Utility] TridionRawPageUtility", function() {
    describe("[Method] isTridionRawPageContentEnvelopeModel", function() {
        context("[Success] Raw Content Envelope", function() {
            let response: boolean;
            before(function() {
                response = TridionRawPageUtility.isTridionRawPageContentEnvelopeModel({
                    data: {
                        RevisionDate: "2025-10-06T20:24:57.203Z"
                    }
                });
            });

            it("should return true", function() {
                expect(response).to.equal(true);
            });
        });

        context("[Success] Raw Content Data Envelope", function() {
            let response: boolean;
            before(function() {
                response = TridionRawPageUtility.isTridionRawPageContentEnvelopeModel({
                    data: {
                        RevisionDate: "2025-10-06T20:24:57.203Z"
                    }
                });
            });

            it("should return true", function() {
                expect(response).to.equal(true);
            });
        });

        context("[Failure] Raw Content Is Not An Envelope", function() {
            let response: boolean;
            before(function() {
                response = TridionRawPageUtility.isTridionRawPageContentEnvelopeModel({ data: [] });
            });

            it("should return false", function() {
                expect(response).to.equal(false);
            });
        });
    });

    describe("[Method] extractRawContent", function() {
        context("[Success] Raw Content Envelope", function() {
            let response: unknown;
            before(function() {
                response = TridionRawPageUtility.extractRawContent({
                    data: {
                        RevisionDate: "2025-10-06T20:24:57.203Z"
                    }
                });
            });

            it("should return the content", function() {
                expectDeepSubset(response, {
                    RevisionDate: "2025-10-06T20:24:57.203Z"
                });
            });
        });

        context("[Success] GraphQL Page Envelope", function() {
            let response: unknown;
            before(function() {
                response = TridionRawPageUtility.extractRawContent({
                    data: {
                        page: {
                            rawContent: {
                                data: {
                                    ComponentPresentations: []
                                }
                            }
                        }
                    }
                });
            });

            it("should return the nested page raw content", function() {
                expectDeepSubset(response, {
                    ComponentPresentations: []
                });
            });
        });

        context("[Success] Raw Content Property", function() {
            let response: unknown;
            before(function() {
                response = TridionRawPageUtility.extractRawContent({
                    rawContent: {
                        data: {
                            Title: "Home"
                        }
                    }
                });
            });

            it("should return rawContent data", function() {
                expectDeepSubset(response, {
                    Title: "Home"
                });
            });
        });

        context("[Success] Data Content", function() {
            let response: unknown;
            before(function() {
                response = TridionRawPageUtility.extractRawContent({
                    data: {
                        data: {
                            Id: "tcm:1-2-64"
                        }
                    }
                });
            });

            it("should return nested data", function() {
                expectDeepSubset(response, {
                    Id: "tcm:1-2-64"
                });
            });
        });

        context("[Success] Data Without Content", function() {
            let response: unknown;
            before(function() {
                response = TridionRawPageUtility.extractRawContent({
                    data: {
                        Id: "tcm:1-3-64"
                    }
                });
            });

            it("should return data", function() {
                expectDeepSubset(response, {
                    Id: "tcm:1-3-64"
                });
            });
        });

        context("[Success] Empty Envelope", function() {
            let rawContent: unknown;
            let response: unknown;
            before(function() {
                rawContent = {};
                response = TridionRawPageUtility.extractRawContent(rawContent);
            });

            it("should return the original value", function() {
                expect(response).to.equal(rawContent);
            });
        });

        context("[Failure] Primitive Raw Content", function() {
            let response: unknown;
            before(function() {
                response = TridionRawPageUtility.extractRawContent(1);
            });

            it("should return the original value", function() {
                expect(response).to.equal(1);
            });
        });
    });

    describe("[Method] getEmptyComponentPresentationFields", function() {
        context("[Success] Returns Targets For Empty Fields", function() {
            let response: ComponentPresentationFieldTargetLogicModel[];
            before(function() {
                response = TridionRawPageUtility.getEmptyComponentPresentationFields({
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Id: "tcm:58-27805-16",
                                    Fields: {}
                                },
                                ComponentTemplate: {
                                    Id: "tcm:58-27641-32"
                                }
                            },
                            {
                                Component: {
                                    Id: "tcm:58-252876-16",
                                    Fields: { Resource: { Values: ["value"] } },
                                    MetadataFields: {}
                                },
                                ComponentTemplate: {
                                    Id: "tcm:58-45319-32"
                                }
                            }
                        ]
                    }
                });
            });

            it("should return component and template item ids", function() {
                expectDeepSubset(response, [
                    { componentId: 27805, templateId: 27641, presentationIndex: 0 },
                    { componentId: 252876, templateId: 45319, presentationIndex: 1 }
                ]);
            });
        });

        context("[Success] Skips Populated And Invalid Component Presentations", function() {
            let response: ComponentPresentationFieldTargetLogicModel[];
            before(function() {
                response = TridionRawPageUtility.getEmptyComponentPresentationFields({
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Id: "tcm:58-1-16",
                                    Fields: { headline: { Values: ["Welcome"] } },
                                    MetadataFields: { channel: { Values: ["shared"] } }
                                },
                                ComponentTemplate: {
                                    Id: "tcm:58-2-32"
                                }
                            },
                            {
                                Component: {
                                    Id: "not-a-tcm-id",
                                    Fields: {}
                                },
                                ComponentTemplate: {
                                    Id: "tcm:58-3-32"
                                }
                            },
                            {
                                Component: {
                                    Id: "tcm:58-4-16",
                                    Fields: {}
                                }
                            }
                        ]
                    }
                });
            });

            it("should return no targets", function() {
                expectDeepSubset(response, []);
            });
        });

        context("[Failure] Raw Content Cannot Be Parsed", function() {
            let response: ComponentPresentationFieldTargetLogicModel[];
            before(function() {
                response = TridionRawPageUtility.getEmptyComponentPresentationFields({ rawContent: {} });
            });

            it("should return no targets", function() {
                expectDeepSubset(response, []);
            });
        });

        context("[Failure] Component Id Is Not A String", function() {
            let response: ComponentPresentationFieldTargetLogicModel[];
            before(function() {
                response = TridionRawPageUtility.getEmptyComponentPresentationFields({
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Id: 27805,
                                    Fields: {}
                                },
                                ComponentTemplate: {
                                    Id: "tcm:58-27641-32"
                                }
                            }
                        ]
                    }
                });
            });

            it("should return no targets", function() {
                expectDeepSubset(response, []);
            });
        });

        context("[Failure] Component Presentations Is Not An Array", function() {
            let response: ComponentPresentationFieldTargetLogicModel[];
            before(function() {
                response = TridionRawPageUtility.getEmptyComponentPresentationFields({
                    data: {
                        ComponentPresentations: {}
                    }
                });
            });

            it("should return no targets", function() {
                expectDeepSubset(response, []);
            });
        });
    });

    describe("[Method] mergeComponentPresentationTargetFields", function() {
        context("[Success] Merges Targeted Component Presentation Fields", function() {
            let response: unknown;

            before(function() {
                response = TridionRawPageUtility.mergeComponentPresentationTargetFields(
                    {
                        data: {
                            ComponentPresentations: [
                                {
                                    Component: {
                                        Id: "tcm:58-252876-16",
                                        Fields: {},
                                        MetadataFields: {}
                                    },
                                    ComponentTemplate: {
                                        Id: "tcm:58-45319-32"
                                    }
                                }
                            ]
                        }
                    },
                    { componentId: 252876, templateId: 45319, presentationIndex: 0 },
                    {
                        rawContent: {
                            data: {
                                Component: {
                                    Id: "tcm:58-252876-16",
                                    Fields: {
                                        Resource: { Values: ["com.udx.association_title_bar"] }
                                    },
                                    MetadataFields: {
                                        channel: { Values: ["shared"] }
                                    }
                                },
                                ComponentTemplate: {
                                    Id: "tcm:58-45319-32"
                                }
                            }
                        }
                    }
                );
            });

            it("should merge loaded fields", function() {
                expect(response).to.have.nested.property(
                    "data.ComponentPresentations[0].Component.Fields.Resource.Values"
                ).that.deep.equals(["com.udx.association_title_bar"]);
            });

            it("should merge loaded metadata fields", function() {
                expect(response).to.have.nested.property(
                    "data.ComponentPresentations[0].Component.MetadataFields.channel.Values"
                ).that.deep.equals(["shared"]);
            });
        });

        context("[Success] Primitive Details Leave Fields Empty", function() {
            let response: unknown;

            before(function() {
                response = TridionRawPageUtility.mergeComponentPresentationTargetFields(
                    {
                        data: {
                            ComponentPresentations: [
                                {
                                    Component: {
                                        Id: "tcm:58-252876-16",
                                        Fields: {},
                                        MetadataFields: {}
                                    },
                                    ComponentTemplate: {
                                        Id: "tcm:58-45319-32"
                                    }
                                }
                            ]
                        }
                    },
                    { componentId: 252876, templateId: 45319, presentationIndex: 0 },
                    "not-a-component-presentation"
                );
            });

            it("should keep original empty fields", function() {
                expect(response).to.have.nested.property(
                    "data.ComponentPresentations[0].Component.Fields"
                ).that.deep.equals({});
            });
        });

        context("[Failure] Detail Component Template Id Is Not A String", function() {
            let rawContent: TridionFlattenedFieldsLogicModel;
            let response: unknown;

            before(function() {
                rawContent = {
                    data: {
                        ComponentPresentations: []
                    }
                };

                response = TridionRawPageUtility.mergeComponentPresentationTargetFields(
                    rawContent,
                    { componentId: 252876, templateId: 45319, presentationIndex: 0 },
                    {
                        rawContent: {
                            data: {
                                Component: {
                                    Id: "tcm:58-252876-16"
                                },
                                ComponentTemplate: {
                                    Id: 45319
                                }
                            }
                        }
                    }
                );
            });

            it("should return unchanged raw content", function() {
                expect(response).to.equal(rawContent);
            });
        });

        context("[Failure] Detail Target Does Not Match", function() {
            let rawContent: TridionFlattenedFieldsLogicModel;
            let response: unknown;

            before(function() {
                rawContent = {
                    data: {
                        ComponentPresentations: []
                    }
                };

                response = TridionRawPageUtility.mergeComponentPresentationTargetFields(
                    rawContent,
                    { componentId: 252876, templateId: 45319, presentationIndex: 0 },
                    {
                        rawContent: {
                            data: {
                                Component: {
                                    Id: "tcm:58-252877-16"
                                },
                                ComponentTemplate: {
                                    Id: "tcm:58-45319-32"
                                }
                            }
                        }
                    }
                );
            });

            it("should return unchanged raw content", function() {
                expect(response).to.equal(rawContent);
            });
        });
    });

    describe("[Method] mergeComponentPresentationFields", function() {
        context("[Success] Merges Empty Fields And MetadataFields", function() {
            let rawContent: TridionFlattenedFieldsLogicModel;
            let response: unknown;
            before(function() {
                rawContent = {
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Id: "tcm:58-252876-16",
                                    Fields: {},
                                    MetadataFields: {},
                                    RevisionDate: "2024-01-03T00:00:00.000Z",
                                    Version: 14
                                },
                                ComponentTemplate: {
                                    Id: "tcm:58-45319-32"
                                }
                            }
                        ]
                    }
                };

                response = TridionRawPageUtility.mergeComponentPresentationFields(rawContent, {
                    rawContent: {
                        data: {
                            Component: {
                                Id: "tcm:58-252876-16",
                                Fields: {
                                    Resource: { Values: ["com.udx.association_title_bar"] }
                                },
                                MetadataFields: {
                                    channel: { Values: ["shared"] }
                                },
                                LastPublishedDate: "2024-01-01T00:00:00.000Z",
                                RevisionDate: "2024-01-10T00:00:00.000Z",
                                ComponentType: 1,
                                Version: 17,
                                Title: "Loaded Resource"
                            },
                            ComponentTemplate: {
                                Id: "tcm:58-45319-32"
                            }
                        }
                    }
                });
            });

            it("should merge fields into the matching component presentation", function() {
                expect(response).to.have.nested.property(
                    "data.ComponentPresentations[0].Component.Fields"
                ).that.deep.equals({
                    Resource: { Values: ["com.udx.association_title_bar"] }
                });
            });

            it("should merge metadata fields into the matching component presentation", function() {
                expect(response).to.have.nested.property(
                    "data.ComponentPresentations[0].Component.MetadataFields"
                ).that.deep.equals({
                    channel: { Values: ["shared"] }
                });
            });

            it("should merge missing component presentation component fields", function() {
                expect(response).to.have.nested.property(
                    "data.ComponentPresentations[0].Component"
                ).that.includes({
                    LastPublishedDate: "2024-01-01T00:00:00.000Z",
                    ComponentType: 1,
                    Title: "Loaded Resource"
                });
            });

            it("should prioritize the latest values for all scalar component fields", function() {
                expect(response).to.have.nested.property(
                    "data.ComponentPresentations[0].Component"
                ).that.includes({
                    LastPublishedDate: "2024-01-01T00:00:00.000Z",
                    RevisionDate: "2024-01-10T00:00:00.000Z",
                    ComponentType: 1,
                    Version: 17,
                    Title: "Loaded Resource"
                });
            });

            it("should not mutate the original raw content", function() {
                expect(rawContent).to.have.nested.property(
                    "data.ComponentPresentations[0].Component.Fields"
                ).that.deep.equals({});
            });
        });

        context("[Success] Preserves Existing Populated Fields", function() {
            let rawContent: TridionFlattenedFieldsLogicModel;
            let response: unknown;
            before(function() {
                rawContent = {
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Id: "tcm:58-27805-16",
                                    Fields: {
                                        Resource: { Values: ["existing"] }
                                    },
                                    MetadataFields: {}
                                },
                                ComponentTemplate: {
                                    Id: "tcm:58-27641-32"
                                }
                            }
                        ]
                    }
                };

                response = TridionRawPageUtility.mergeComponentPresentationFields(rawContent, {
                    rawContent: {
                        data: {
                            Component: {
                                Id: "tcm:58-27805-16",
                                Fields: {
                                    Resource: { Values: ["loaded"] }
                                },
                                MetadataFields: {
                                    channel: { Values: ["shared"] }
                                }
                            },
                            ComponentTemplate: {
                                Id: "tcm:58-27641-32"
                            }
                        }
                    }
                });
            });

            it("should keep existing fields", function() {
                expect(response).to.have.nested.property(
                    "data.ComponentPresentations[0].Component.Fields"
                ).that.deep.equals({
                    Resource: { Values: ["existing"] }
                });
            });

            it("should merge only empty metadata fields", function() {
                expect(response).to.have.nested.property(
                    "data.ComponentPresentations[0].Component.MetadataFields"
                ).that.deep.equals({
                    channel: { Values: ["shared"] }
                });
            });
        });

        context("[Success] Merges Component Presentation Without Presentation Index", function() {
            let response: unknown;
            before(function() {
                response = TridionRawPageUtility.mergeComponentPresentationFields({
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Id: "tcm:58-129717-16",
                                    Fields: {},
                                    MetadataFields: {}
                                },
                                ComponentTemplate: {
                                    Id: "tcm:58-78529-32"
                                }
                            }
                        ]
                    }
                }, {
                    rawContent: {
                        data: {
                            Component: {
                                Id: "tcm:58-129717-16",
                                Fields: { spacer: { Values: ["large"] } },
                                MetadataFields: {}
                            },
                            ComponentTemplate: {
                                Id: "tcm:58-78529-32"
                            }
                        }
                    }
                });
            });

            it("should merge into the matching component presentation", function() {
                expect(response).to.have.nested.property(
                    "data.ComponentPresentations[0].Component.Fields.spacer.Values"
                ).that.deep.equals(["large"]);
            });
        });

        context("[Success] Merges Duplicate Component Presentations By Presentation Index", function() {
            let response: unknown;
            before(function() {
                response = TridionRawPageUtility.mergeComponentPresentationFields({
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Id: "tcm:58-129717-16",
                                    Fields: {},
                                    MetadataFields: {}
                                },
                                ComponentTemplate: {
                                    Id: "tcm:58-78529-32"
                                }
                            },
                            {
                                Component: {
                                    Id: "tcm:58-129717-16",
                                    Fields: {},
                                    MetadataFields: {}
                                },
                                ComponentTemplate: {
                                    Id: "tcm:58-78529-32"
                                }
                            }
                        ]
                    }
                }, {
                    presentationIndex: 1,
                    rawContent: {
                        data: {
                            Component: {
                                Id: "tcm:58-129717-16",
                                Fields: { spacer: { Values: ["large"] } },
                                MetadataFields: {}
                            },
                            ComponentTemplate: {
                                Id: "tcm:58-78529-32"
                            }
                        }
                    }
                });
            });

            it("should leave the first duplicate unchanged", function() {
                expect(response).to.have.nested.property(
                    "data.ComponentPresentations[0].Component.Fields"
                ).that.deep.equals({});
            });

            it("should merge into the indexed duplicate", function() {
                expect(response).to.have.nested.property(
                    "data.ComponentPresentations[1].Component.Fields.spacer.Values"
                ).that.deep.equals(["large"]);
            });
        });

        context("[Failure] Component Presentation Details Do Not Match", function() {
            let rawContent: TridionFlattenedFieldsLogicModel;
            let response: unknown;
            before(function() {
                rawContent = {
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Id: "tcm:58-1-16",
                                    Fields: {}
                                },
                                ComponentTemplate: {
                                    Id: "tcm:58-2-32"
                                }
                            }
                        ]
                    }
                };

                response = TridionRawPageUtility.mergeComponentPresentationFields(rawContent, {
                    rawContent: {
                        data: {
                            Component: {
                                Id: "tcm:58-3-16",
                                Fields: { Resource: { Values: ["value"] } }
                            },
                            ComponentTemplate: {
                                Id: "tcm:58-4-32"
                            }
                        }
                    }
                });
            });

            it("should return unchanged raw content", function() {
                expectDeepSubset(response, rawContent);
            });
        });

        context("[Failure] Raw Content Cannot Be Parsed", function() {
            let response: unknown;
            before(function() {
                response = TridionRawPageUtility.mergeComponentPresentationFields(undefined, {
                    rawContent: {
                        data: {
                            Component: {
                                Id: "tcm:58-3-16",
                                Fields: { Resource: { Values: ["value"] } }
                            },
                            ComponentTemplate: {
                                Id: "tcm:58-4-32"
                            }
                        }
                    }
                });
            });

            it("should return the original raw content value", function() {
                expect(response).to.equal(undefined);
            });
        });

        context("[Failure] Component Presentation Details Cannot Be Parsed", function() {
            let rawContent: TridionFlattenedFieldsLogicModel;
            let response: unknown;
            before(function() {
                rawContent = {
                    data: {
                        ComponentPresentations: []
                    }
                };

                response = TridionRawPageUtility.mergeComponentPresentationFields(rawContent, undefined);
            });

            it("should return unchanged raw content", function() {
                expectDeepSubset(response, rawContent);
            });
        });

        context("[Failure] Component Presentation Detail Component Is Missing", function() {
            let rawContent: TridionFlattenedFieldsLogicModel;
            let response: unknown;
            before(function() {
                rawContent = {
                    data: {
                        ComponentPresentations: []
                    }
                };

                response = TridionRawPageUtility.mergeComponentPresentationFields(rawContent, {
                    rawContent: {
                        data: {
                            ComponentTemplate: {
                                Id: "tcm:58-4-32"
                            }
                        }
                    }
                });
            });

            it("should return unchanged raw content", function() {
                expectDeepSubset(response, rawContent);
            });
        });

        context("[Failure] Component Presentation Detail Component Id Is Not A String", function() {
            let rawContent: TridionFlattenedFieldsLogicModel;
            let response: unknown;
            before(function() {
                rawContent = {
                    data: {
                        ComponentPresentations: []
                    }
                };

                response = TridionRawPageUtility.mergeComponentPresentationFields(rawContent, {
                    rawContent: {
                        data: {
                            Component: {
                                Id: 3,
                                Fields: { Resource: { Values: ["value"] } }
                            },
                            ComponentTemplate: {
                                Id: "tcm:58-4-32"
                            }
                        }
                    }
                });
            });

            it("should return unchanged raw content", function() {
                expectDeepSubset(response, rawContent);
            });
        });

        context("[Failure] Component Presentation Details Are Primitive", function() {
            let rawContent: TridionFlattenedFieldsLogicModel;
            let response: unknown;
            before(function() {
                rawContent = {
                    data: {
                        ComponentPresentations: []
                    }
                };

                response = TridionRawPageUtility.mergeComponentPresentationFields(rawContent, 1);
            });

            it("should return unchanged raw content", function() {
                expectDeepSubset(response, rawContent);
            });
        });

        context("[Failure] Copied Raw Content Cannot Be Parsed", function() {
            let rawContent: TridionFlattenedFieldsLogicModel;
            let response: unknown;
            let dataAccessCount: number;
            before(function() {
                dataAccessCount = 0;
                rawContent = {};
                Object.defineProperty(rawContent, "data", {
                    enumerable: true,
                    get() {
                        dataAccessCount += 1;
                        return dataAccessCount === 1 ? {
                            ComponentPresentations: [
                                {
                                    Component: {
                                        Id: "tcm:58-1-16",
                                        Fields: {}
                                    },
                                    ComponentTemplate: {
                                        Id: "tcm:58-2-32"
                                    }
                                }
                            ]
                        } : [];
                    }
                });

                response = TridionRawPageUtility.mergeComponentPresentationFields(rawContent, {
                    Component: {
                        Id: "tcm:58-1-16",
                        Fields: { loaded: { Values: ["value"] } }
                    },
                    ComponentTemplate: {
                        Id: "tcm:58-2-32"
                    }
                });
            });

            it("should return original raw content when copied content is not parseable", function() {
                expect(response).to.equal(rawContent);
            });

            it("should parse direct component presentation details", function() {
                expect(dataAccessCount).to.be.greaterThan(1);
            });
        });
    });

    describe("[Method] extractLinkedComponentValues", function() {
        context("[Success] Page Raw Content", function() {
            let response: unknown[];
            before(function() {
                response = TridionRawPageUtility.extractLinkedComponentValues({
                    ComponentPresentations: [
                        {
                            Component: {
                                Id: "tcm:1-10-16",
                                Fields: {
                                    related: {
                                        LinkedComponentValues: [
                                            { Id: "tcm:1-11-16" },
                                            { Id: "tcm:1-12-64" },
                                            { Id: "not-a-tcm-id" },
                                            { Id: 13 },
                                            null
                                        ]
                                    }
                                }
                            }
                        }
                    ]
                });
            });

            it("should return only linked component values", function() {
                expectDeepSubset(response, [
                    { Id: "tcm:1-11-16" },
                    { Id: "tcm:1-12-64" },
                    { Id: "not-a-tcm-id" },
                    { Id: 13 },
                    null
                ]);
            });
        });

        context("[Success] Nested Linked Components", function() {
            let response: unknown[];
            before(function() {
                response = TridionRawPageUtility.extractLinkedComponentValues({
                    Fields: {
                        parent: {
                            EmbeddedValues: [
                                {
                                    child: {
                                        LinkedComponentValues: [
                                            {
                                                Id: "tcm:1-20-16",
                                                Fields: {
                                                    related: {
                                                        LinkedComponentValues: [
                                                            { Id: "tcm:1-21-16" }
                                                        ]
                                                    }
                                                }
                                            }
                                        ]
                                    }
                                }
                            ]
                        }
                    }
                });
            });

            it("should return nested linked component values", function() {
                expectDeepSubset(response, [
                    {
                        Id: "tcm:1-20-16",
                        Fields: {
                            related: {
                                LinkedComponentValues: [
                                    { Id: "tcm:1-21-16" }
                                ]
                            }
                        }
                    }
                ]);
            });
        });

        context("[Success] Root Linked Component Values Only", function() {
            let response: unknown[];
            before(function() {
                response = TridionRawPageUtility.extractLinkedComponentValues({
                    LinkedComponentValues: [
                        { Id: "tcm:1-20-16" }
                    ]
                });
            });

            it("should return linked component values", function() {
                expectDeepSubset(response, [
                    { Id: "tcm:1-20-16" }
                ]);
            });
        });

        context("[Success] Root Array Values", function() {
            let response: unknown[];
            before(function() {
                response = TridionRawPageUtility.extractLinkedComponentValues([
                    {
                        LinkedComponentValues: [
                            { Id: "tcm:1-30-16" }
                        ],
                        Nested: {
                            Title: "not linked"
                        }
                    },
                    1
                ]);
            });

            it("should inspect each array entry", function() {
                expectDeepSubset(response, [
                    { Id: "tcm:1-30-16" }
                ]);
            });
        });

        context("[Failure] Primitive Or No Linked Components", function() {
            let primitiveResponse: unknown[];
            let objectResponse: unknown[];
            before(function() {
                primitiveResponse = TridionRawPageUtility.extractLinkedComponentValues(1);
                objectResponse = TridionRawPageUtility.extractLinkedComponentValues({
                    Component: { Id: "tcm:1-40-16" }
                });
            });

            it("should return an empty array for primitive content", function() {
                expectDeepSubset(primitiveResponse, []);
            });

            it("should return an empty array when linked components are absent", function() {
                expectDeepSubset(objectResponse, []);
            });
        });
    });

    describe("[Method] flatten", function() {
        context("[Success] Preserves Keyword XPath And Template Numeric Values", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;

            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        ComponentPresentations: [{
                            Component: {
                                Fields: {
                                    title: {
                                        Name: "Title",
                                        FieldType: 3,
                                        KeywordValues: [{
                                            Key: "feature",
                                            MetadataFields: {
                                                description: {
                                                    Name: "Description",
                                                    Values: ["Feature description"],
                                                    XPath: "/Metadata/description"
                                                }
                                            }
                                        }]
                                    }
                                }
                            },
                            ComponentTemplate: {
                                MetadataFields: {
                                    numbers: { Name: "Numbers", Values: ["Template value"], NumericValues: [2] }
                                }
                            }
                        }]
                    }
                }, "/feature.html");
            });

            it("should preserve the keyword metadata XPath", function() {
                const component = componentPresentationsOrEmpty(response)[0].Component;
                const keywords = arrayOrEmpty(recordOrEmpty(component?.Fields?.title).KeywordValues);
                const metadata = recordOrEmpty(recordOrEmpty(keywords[0]).MetadataFields);
                const description = recordOrEmpty(metadata.description);

                expect(description).to.have.property("XPath", "/Metadata/description");
            });

            it("should preserve the nonempty template numeric array", function() {
                const template = componentPresentationsOrEmpty(response)[0].ComponentTemplate;
                const metadata = recordOrEmpty(template?.MetadataFields?.numbers);

                expect(metadata.NumericValues).to.deep.equal([2]);
            });
        });

        context("[Success] Page Response", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        RevisionDate: "2025-10-06T20:24:57.203Z",
                        Filename: "index",
                        Schema: { RootElementName: "Page Metadata" },
                        MetadataFields: {
                            Theme: {
                                Name: "Theme",
                                Values: ["Default Theme"],
                                FieldType: 3,
                                CategoryName: "Theme Category",
                                CategoryId: "tcm:58-100-512",
                                KeywordValues: [
                                    {
                                        Title: "Default Theme"
                                    }
                                ]
                            }
                        },
                        Publication: {
                            Id: "tcm:0-58-1",
                            Title: "060 UO.com Website (EN-US)",
                            ExtraField: "ignored"
                        },
                        ComponentPresentations: [
                            {
                                Component: {
                                    Fields: { headline: { Values: ["Welcome"] } },
                                    MetadataFields: {},
                                    Folder: { Id: "folder-id" },
                                    Publication: { Id: "publication-id" },
                                    OwningPublication: { Id: "owning-publication-id" },
                                    Id: "tcm:58-1-16",
                                    Title: "Hero"
                                },
                                ComponentTemplate: {
                                    RevisionDate: "2024-08-22T18:40:23.427Z",
                                    Id: "tcm:58-2-32",
                                    Title: "Hero Template"
                                },
                                IsDynamic: true,
                                OrderOnPage: 0
                            }
                        ],
                        StructureGroup: { Id: "structure-group" },
                        Categories: [],
                        OwningPublication: { Id: "owning-publication-id" },
                        Id: "tcm:58-8582-64",
                        Title: "000 Home"
                    },
                    charSet: "UTF8"
                }, "/index.html");
            });

            it("should return the page response", function() {
                expectDeepSubset(response, {
                    id: "/index.html",
                    schema: "Pages",
                    data: {
                        RevisionDate: "2025-10-06T20:24:57.203Z",
                        Filename: "index",
                        MetadataFields: {
                            Theme: {
                                Name: "Theme",
                                Values: ["Default Theme"],
                                NumericValues: [],
                                DateTimeValues: [],
                                LinkedComponentValues: [],
                                FieldType: 3,
                                CategoryName: "Theme Category",
                                CategoryId: "tcm:58-100-512",
                                KeywordValues: [
                                    {
                                        IsRoot: "",
                                        IsAbstract: "",
                                        Description: "",
                                        Key: "",
                                        TaxonomyId: "",
                                        Path: "",
                                        RelatedKeywords: [],
                                        ParentKeywords: [],
                                        MetadataFields: {},
                                        Id: "",
                                        Title: "Default Theme"
                                    }
                                ]
                            }
                        },
                        Publication: {
                            Id: "tcm:0-58-1",
                            Title: "060 UO.com Website (EN-US)"
                        },
                        ComponentPresentations: [
                            {
                                Component: {
                                    Fields: {
                                        headline: {
                                            Name: "",
                                            Values: ["Welcome"],
                                            FieldType: 0
                                        }
                                    },
                                    MetadataFields: {},
                                    Id: "tcm:58-1-16",
                                    Title: "Hero"
                                },
                                ComponentTemplate: {
                                    RevisionDate: "2024-08-22T18:40:23.427Z",
                                    Id: "tcm:58-2-32",
                                    Title: "Hero Template"
                                },
                                IsDynamic: true,
                                OrderOnPage: 0
                            }
                        ],
                        Id: "tcm:58-8582-64",
                        Title: "000 Home"
                    }
                });
            });
        });

        context("[Success] Page Template GraphQL Fields", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        PageTemplate: {
                            FileExtension: "html",
                            Folder: { Id: "folder-id" },
                            MetadataFields: { ViewName: { Values: ["view"] } },
                            OwningPublication: { Id: "owning-publication-id" },
                            Publication: { Id: "publication-id" },
                            Id: "tcm:58-47937-128",
                            Title: "K2 White Layout - Angular"
                        }
                    }
                }, "/index.html");
            });

            it("should return only the compact page template fields", function() {
                expect(response?.data.PageTemplate).to.deep.equal({
                    FileExtension: "html",
                    Id: "tcm:58-47937-128",
                    Title: "K2 White Layout - Angular"
                });
            });
        });

        context("[Success] Full Tridion Metadata", function() {
            const rawContent = {
                data: {
                    Filename: "index",
                    PageTemplate: {
                        FileExtension: "html",
                        Folder: { PublicationId: "tcm:0-166-1", Id: "tcm:166-17685-2", Title: "Page Templates - GDS" },
                        Publication: { Id: "tcm:0-166-1", Title: "060 USH Meetings and Events (EN-US)" },
                        OwningPublication: { Id: "tcm:0-50-1", Title: "040 Global Design" },
                        Id: "tcm:166-141313-128",
                        Title: "GDS Default Detail Page Template"
                    },
                    Schema: { Id: "tcm:166-75948-8", Title: "Page Metadata" },
                    ComponentPresentations: [
                        {
                            Component: {
                                Schema: { RootElementName: "Content", Id: "tcm:166-1-8", Title: "Content" },
                                Fields: {
                                    description: {
                                        Name: "description",
                                        Values: ["<p xmlns=\"http://www.w3.org/1999/xhtml\">Hello</p>"],
                                        NumericValues: [],
                                        DateTimeValues: [],
                                        LinkedComponentValues: [],
                                        FieldType: 2,
                                        XPath: "tcm:Content/custom:Content/custom:description",
                                        KeywordValues: []
                                    }
                                },
                                Folder: { PublicationId: "tcm:0-166-1", Id: "tcm:166-2-2", Title: "Content" },
                                Publication: { Id: "tcm:0-166-1", Title: "060 USH Meetings and Events (EN-US)" },
                                Id: "tcm:166-100",
                                Title: "Component"
                            },
                            ComponentTemplate: {
                                OutputFormat: "HTML Fragment",
                                Folder: { PublicationId: "tcm:0-166-1", Id: "tcm:166-3-2", Title: "Templates" },
                                Id: "tcm:166-200-32",
                                Title: "Template"
                            },
                            IsDynamic: false
                        }
                    ]
                }
            };
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            let compactResponse: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten(rawContent, "/index.html", undefined, undefined, true);
                compactResponse = TridionRawPageUtility.flatten(rawContent, "/index.html");
            });

            it("should have retained the page template metadata", function() {
                expect(response?.data.PageTemplate).to.deep.equal(rawContent.data.PageTemplate);
            });

            it("should have retained the page schema", function() {
                expect(response?.data.Schema).to.deep.equal(rawContent.data.Schema);
            });

            it("should have retained the component folder", function() {
                expect(componentPresentationsOrEmpty(response)[0].Component?.Folder).to.deep.equal(
                    rawContent.data.ComponentPresentations[0].Component.Folder
                );
            });

            it("should have retained the component publication", function() {
                expect(componentPresentationsOrEmpty(response)[0].Component?.Publication).to.deep.equal(
                    rawContent.data.ComponentPresentations[0].Component.Publication
                );
            });

            it("should have retained the component template output format", function() {
                expect(componentPresentationsOrEmpty(response)[0].ComponentTemplate?.OutputFormat).to.equal("HTML Fragment");
            });

            it("should have retained the component template folder", function() {
                expect(componentPresentationsOrEmpty(response)[0].ComponentTemplate?.Folder).to.deep.equal(
                    rawContent.data.ComponentPresentations[0].ComponentTemplate.Folder
                );
            });

            it("should have kept the computed order on page", function() {
                expect(componentPresentationsOrEmpty(response)[0].OrderOnPage).to.equal(0);
            });

            it("should have retained the empty field arrays and XPath while still normalizing the values", function() {
                const description = recordOrEmpty(componentPresentationsOrEmpty(response)[0].Component?.Fields?.description);
                expect(description).to.deep.equal({
                    Name: "description",
                    Values: ["<p>Hello</p>"],
                    NumericValues: [],
                    DateTimeValues: [],
                    LinkedComponentValues: [],
                    FieldType: 2,
                    XPath: "tcm:Content/custom:Content/custom:description",
                    KeywordValues: []
                });
            });

            it("should have omitted the page schema when full metadata is not requested", function() {
                expect(compactResponse?.data.Schema).to.equal(undefined);
            });

            it("should have omitted the component folder when full metadata is not requested", function() {
                expect(componentPresentationsOrEmpty(compactResponse)[0].Component?.Folder).to.equal(undefined);
            });

            it("should have omitted the component template output format when full metadata is not requested", function() {
                expect(componentPresentationsOrEmpty(compactResponse)[0].ComponentTemplate?.OutputFormat).to.equal(undefined);
            });

            it("should have omitted the field XPath when full metadata is not requested", function() {
                expect(recordOrEmpty(componentPresentationsOrEmpty(compactResponse)[0].Component?.Fields?.description).XPath).to.equal(undefined);
            });
        });

        context("[Success] Full Tridion Metadata With Filtered Arrays", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        ComponentPresentations: [
                            null,
                            { Component: { Folder: { Id: "folder-id" }, Id: "tcm:166-100", Title: "Component" } }
                        ]
                    }
                }, "/index.html", undefined, undefined, true);
            });

            it("should have kept the filtered component presentations", function() {
                expect(componentPresentationsOrEmpty(response)).to.have.length(1);
            });

            it("should not have restored keys into arrays that can no longer be aligned with the source", function() {
                expect(componentPresentationsOrEmpty(response)[0].Component?.Folder).to.equal(undefined);
            });
        });

        context("[Success] Component Presentations", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        ComponentPresentations: [
                            {
                                Page: {
                                    Id: "tcm:58-100-64",
                                    Nested: {
                                        Values: ["page"]
                                    }
                                },
                                Component: {
                                    Fields: { headline: { Values: ["Welcome"] } },
                                    MetadataFields: {},
                                    Folder: { Id: "folder-id" },
                                    Publication: { Id: "publication-id" },
                                    OwningPublication: { Id: "owning-publication-id" },
                                    Id: "tcm:58-1-16",
                                    Title: "Hero"
                                },
                                ComponentTemplate: {
                                    RevisionDate: "2024-08-22T18:40:23.427Z",
                                    Id: "tcm:58-2-32",
                                    Title: "Hero Template"
                                },
                                RenderedContent: "<div></div>",
                                IsDynamic: true,
                                OrderOnPage: 0,
                                Conditions: [
                                    { Name: "condition" }
                                ],
                                TargetGroupConditions: [
                                    { Name: "target" }
                                ],
                                CustomValue: {
                                    Nested: ["custom"]
                                }
                            }
                        ]
                    }
                }, "/index.html");
            });

            it("should copy component presentation fields", function() {
                const componentPresentation = componentPresentationsOrEmpty(response)[0];
                expectDeepSubset(componentPresentation, {
                    Component: {
                        Fields: {
                            headline: {
                                Name: "",
                                Values: ["Welcome"],
                                FieldType: 0
                            }
                        },
                        MetadataFields: {},
                        Id: "tcm:58-1-16",
                        Title: "Hero"
                    },
                    ComponentTemplate: {
                        RevisionDate: "2024-08-22T18:40:23.427Z",
                        Id: "tcm:58-2-32",
                        Title: "Hero Template"
                    },
                    RenderedContent: "<div></div>",
                    IsDynamic: true,
                    OrderOnPage: 0
                });
                expect(componentPresentation).to.not.have.property("Page");
                expect(componentPresentation).to.not.have.property("Conditions");
                expect(componentPresentation).to.not.have.property("TargetGroupConditions");
                expect(componentPresentation).to.not.have.property("CustomValue");
            });

            it("should place component first in serialized component presentations", function() {
                expect(Object.keys(componentPresentationsOrEmpty(response)[0] ?? {}).slice(0, 2)).to.deep.equal([
                    "Component",
                    "ComponentTemplate"
                ]);
            });
        });

        context("[Success] Component Fields", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    LastPublishedDate: "2024-11-14T15:37:12.89Z",
                                    RevisionDate: "2024-11-14T15:37:12.89Z",
                                    ResolvedUrl: "/top-level-url",
                                    Folder: { Id: "folder-id" },
                                    Publication: { Id: "publication-id" },
                                    OwningPublication: { Id: "owning-publication-id" },
                                    Schema: {
                                        Folder: {
                                            PublicationId: "schema-folder-publication-id",
                                            Id: "schema-folder-id",
                                            Title: "Schema Folder",
                                            ExtraField: "ignored"
                                        },
                                        RootElementName: "Hero",
                                        Publication: {
                                            Id: "schema-publication-id",
                                            Title: "Schema Publication",
                                            ExtraField: "ignored"
                                        },
                                        Id: "tcm:58-400-8",
                                        Title: "Hero Schema",
                                        ExtraField: "ignored"
                                    },
                                    Fields: {
                                        headline: {
                                            Name: "headline",
                                            Values: ["Welcome"],
                                            NumericValues: [],
                                            DateTimeValues: [],
                                            LinkedComponentValues: [],
                                            EmbeddedSchema: { Id: "ignored-embedded-schema" },
                                            FieldType: 0,
                                            XPath: "/Content/headline",
                                            KeywordValues: []
                                        },
                                        sortOrder: {
                                            Name: "sortOrder",
                                            Values: ["1"],
                                            NumericValues: [1],
                                            DateTimeValues: ["2025-01-01T00:00:00.000Z"],
                                            FieldType: 8,
                                            KeywordValues: []
                                        },
                                        color: {
                                            Name: "color",
                                            Values: ["Blue"],
                                            FieldType: 3,
                                            CategoryName: "Color",
                                            CategoryId: "tcm:58-100-512",
                                            KeywordValues: [
                                                {
                                                    IsRoot: false,
                                                    IsAbstract: false,
                                                    Description: "Blue",
                                                    Key: "blue",
                                                    TaxonomyId: "taxonomy-id",
                                                    Path: "/Blue",
                                                    RelatedKeywords: [{ Id: "related-keyword-id" }],
                                                    ParentKeywords: [],
                                                    MetadataFields: {},
                                                    Id: "tcm:58-101-1024",
                                                    Title: "Blue"
                                                }
                                            ]
                                        },
                                        backgroundImage: {
                                            Name: "backgroundImage",
                                            Values: ["tcm:58-200-16"],
                                            FieldType: 5,
                                            KeywordValues: [],
                                            LinkedComponentValues: [
                                                {
                                                    ResolvedUrl: "/image.jpg",
                                                    LastPublishedDate: "2024-11-14T15:37:12.89Z",
                                                    RevisionDate: "2024-11-14T15:37:12.89Z",
                                                    Schema: {
                                                        Folder: {
                                                            PublicationId: "image-schema-folder-publication-id",
                                                            Id: "image-schema-folder-id",
                                                            Title: "Image Schema Folder",
                                                            ExtraField: "ignored"
                                                        },
                                                        RootElementName: "Image",
                                                        Publication: {
                                                            Id: "image-schema-publication-id",
                                                            Title: "Image Schema Publication",
                                                            ExtraField: "ignored"
                                                        },
                                                        Id: "tcm:58-400-8",
                                                        Title: "Image Schema",
                                                        ExtraField: "ignored"
                                                    },
                                                    Fields: {
                                                        altText: {
                                                            Name: "altText",
                                                            Values: ["Alt text"],
                                                            NumericValues: [],
                                                            DateTimeValues: [],
                                                            LinkedComponentValues: [],
                                                            FieldType: 0,
                                                            KeywordValues: []
                                                        }
                                                    },
                                                    MetadataFields: {
                                                        imageMetadata: {
                                                            Name: "imageMetadata",
                                                            Values: [],
                                                            NumericValues: [],
                                                            DateTimeValues: [],
                                                            LinkedComponentValues: [],
                                                            EmbeddedValues: [
                                                                {
                                                                    caption: {
                                                                        Name: "caption",
                                                                        Values: ["Caption"],
                                                                        NumericValues: [],
                                                                        DateTimeValues: [],
                                                                        LinkedComponentValues: [],
                                                                        FieldType: 0,
                                                                        KeywordValues: []
                                                                    }
                                                                }
                                                            ],
                                                            EmbeddedSchema: {
                                                                Id: "metadata-schema-id",
                                                                Title: "Metadata Schema",
                                                                ExtraField: "ignored"
                                                            },
                                                            FieldType: 4,
                                                            XPath: "/Metadata/imageMetadata",
                                                            KeywordValues: []
                                                        }
                                                    },
                                                    ComponentType: 0,
                                                    Multimedia: { Url: "/image.jpg" },
                                                    Categories: [
                                                        {
                                                            Keywords: [
                                                                {
                                                                    IsRoot: true,
                                                                    IsAbstract: false,
                                                                    Description: "Media",
                                                                    Key: "media",
                                                                    TaxonomyId: "taxonomy-id",
                                                                    Path: "/Media",
                                                                    RelatedKeywords: [],
                                                                    ParentKeywords: [],
                                                                    MetadataFields: {},
                                                                    Id: "tcm:58-300-1024",
                                                                    Title: "Media"
                                                                }
                                                            ],
                                                            Id: "tcm:58-300-512",
                                                            Title: "Media Category",
                                                            ExtraField: "ignored"
                                                        }
                                                    ],
                                                    Version: 1,
                                                    Id: "tcm:58-200-16",
                                                    Title: "Image"
                                                }
                                            ]
                                        },
                                        link: {
                                            Name: "link",
                                            Values: [],
                                            FieldType: 6,
                                            KeywordValues: [],
                                            LinkedComponentValues: []
                                        },
                                        body: {
                                            Name: "body",
                                            Values: [],
                                            FieldType: 4,
                                            KeywordValues: [],
                                            EmbeddedValues: [
                                                {
                                                    text: {
                                                        Name: "text",
                                                        Values: ["Body copy"],
                                                        NumericValues: [],
                                                        DateTimeValues: [],
                                                        LinkedComponentValues: [],
                                                        EmbeddedSchema: { Id: "ignored-nested-schema" },
                                                        FieldType: 0,
                                                        XPath: "/Content/body/text",
                                                        KeywordValues: []
                                                    }
                                                }
                                            ]
                                        }
                                    },
                                    MetadataFields: {
                                        metaTitle: {
                                            Name: "metaTitle",
                                            Values: ["Meta title"],
                                            NumericValues: [],
                                            FieldType: 0,
                                            XPath: "/Metadata/metaTitle",
                                            KeywordValues: []
                                        }
                                    },
                                    ComponentType: 1,
                                    Multimedia: { Url: "/top-level-media.jpg" },
                                    Categories: [
                                        {
                                            Keywords: [
                                                {
                                                    IsRoot: false,
                                                    IsAbstract: false,
                                                    Description: "Promo",
                                                    Key: "promo",
                                                    TaxonomyId: "taxonomy-id",
                                                    Path: "/Promo",
                                                    RelatedKeywords: [],
                                                    ParentKeywords: [],
                                                    MetadataFields: {},
                                                    Id: "tcm:58-400-1024",
                                                    Title: "Promo"
                                                }
                                            ],
                                            Id: "tcm:58-400-512",
                                            Title: "Promo Category",
                                            ExtraField: "ignored"
                                        }
                                    ],
                                    Version: 2,
                                    Id: "tcm:58-1-16",
                                    Title: "Hero"
                                }
                            }
                        ]
                    }
                }, "/index.html");
            });

            it("should copy top-level component fields", function() {
                const component = componentPresentationsOrEmpty(response)[0].Component;
                expectDeepSubset(component, {
                    LastPublishedDate: "2024-11-14T15:37:12.89Z",
                    RevisionDate: "2024-11-14T15:37:12.89Z",
                    Schema: {
                        Folder: {
                            PublicationId: "schema-folder-publication-id",
                            Id: "schema-folder-id",
                            Title: "Schema Folder"
                        },
                        RootElementName: "Hero",
                        Publication: {
                            Id: "schema-publication-id",
                            Title: "Schema Publication"
                        },
                        Id: "tcm:58-400-8",
                        Title: "Hero Schema"
                    },
                    Fields: {
                        headline: {
                            Name: "headline",
                            Values: ["Welcome"],
                            FieldType: 0,
                            KeywordValues: []
                        },
                        sortOrder: {
                            Name: "sortOrder",
                            Values: ["1"],
                            NumericValues: [1],
                            DateTimeValues: ["2025-01-01T00:00:00.000Z"],
                            FieldType: 8,
                            KeywordValues: []
                        },
                        color: {
                            Name: "color",
                            Values: ["Blue"],
                            FieldType: 3,
                            CategoryName: "Color",
                            CategoryId: "tcm:58-100-512",
                            KeywordValues: [
                                {
                                    IsRoot: false,
                                    IsAbstract: false,
                                    Description: "Blue",
                                    Key: "blue",
                                    ParentKeywords: [],
                                    MetadataFields: {},
                                    Id: "tcm:58-101-1024",
                                    Title: "Blue"
                                }
                            ]
                        },
                        backgroundImage: {
                            Name: "backgroundImage",
                            Values: ["tcm:58-200-16"],
                            FieldType: 5,
                            LinkedComponentValues: [
                                {
                                    ResolvedUrl: "/image.jpg",
                                    LastPublishedDate: "2024-11-14T15:37:12.89Z",
                                    RevisionDate: "2024-11-14T15:37:12.89Z",
                                    Schema: {
                                        Folder: {
                                            PublicationId: "image-schema-folder-publication-id",
                                            Id: "image-schema-folder-id",
                                            Title: "Image Schema Folder"
                                        },
                                        RootElementName: "Image",
                                        Publication: {
                                            Id: "image-schema-publication-id",
                                            Title: "Image Schema Publication"
                                        },
                                        Id: "tcm:58-400-8",
                                        Title: "Image Schema"
                                    },
                                    Fields: {
                                        altText: {
                                            Name: "altText",
                                            Values: ["Alt text"],
                                            FieldType: 0,
                                            KeywordValues: []
                                        }
                                    },
                                    MetadataFields: {
                                        imageMetadata: {
                                            Name: "imageMetadata",
                                            Values: [],
                                            NumericValues: [],
                                            DateTimeValues: [],
                                            LinkedComponentValues: [],
                                            EmbeddedValues: [
                                                {
                                                    caption: {
                                                        Name: "caption",
                                                        Values: ["Caption"],
                                                        NumericValues: [],
                                                        DateTimeValues: [],
                                                        LinkedComponentValues: [],
                                                        FieldType: 0,
                                                        KeywordValues: []
                                                    }
                                                }
                                            ],
                                            EmbeddedSchema: {
                                                Id: "metadata-schema-id",
                                                Title: "Metadata Schema",
                                                Folder: {
                                                    PublicationId: "",
                                                    Id: "",
                                                    Title: ""
                                                },
                                                RootElementName: "",
                                                Publication: {
                                                    Id: "",
                                                    Title: ""
                                                }
                                            },
                                            FieldType: 4,
                                            XPath: "/Metadata/imageMetadata",
                                            KeywordValues: []
                                        }
                                    },
                                    ComponentType: 0,
                                    Multimedia: { Url: "/image.jpg" },
                                    Version: 1,
                                    Id: "tcm:58-200-16",
                                    Title: "Image"
                                }
                            ]
                        },
                        link: {
                            Name: "link",
                            Values: [],
                            FieldType: 6
                        },
                        body: {
                            Name: "body",
                            Values: [],
                            FieldType: 4,
                            EmbeddedValues: [
                                {
                                    text: {
                                        Name: "text",
                                        Values: ["Body copy"],
                                        FieldType: 0,
                                        KeywordValues: []
                                    }
                                }
                            ],
                            KeywordValues: []
                        }
                    },
                    MetadataFields: {
                        metaTitle: {
                            Name: "metaTitle",
                            Values: ["Meta title"],
                            FieldType: 0,
                            KeywordValues: []
                        }
                    },
                    ComponentType: 1,
                    Categories: [
                        {
                            Keywords: [
                                {
                                    IsRoot: false,
                                    IsAbstract: false,
                                    Description: "Promo",
                                    Key: "promo",
                                    TaxonomyId: "taxonomy-id",
                                    Path: "/Promo",
                                    RelatedKeywords: [],
                                    ParentKeywords: [],
                                    MetadataFields: {},
                                    Id: "tcm:58-400-1024",
                                    Title: "Promo"
                                }
                            ],
                            Id: "tcm:58-400-512",
                            Title: "Promo Category"
                        }
                    ],
                    Version: 2,
                    Id: "tcm:58-1-16",
                    Title: "Hero"
                });
            });
        });

        context("[Success] GraphQL Page Raw Content", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        page: {
                            rawContent: {
                                data: {
                                    RevisionDate: "2025-10-06T20:24:57.203Z",
                                    ComponentPresentations: [
                                        {
                                            Component: {
                                                Fields: {},
                                                MetadataFields: {},
                                                Id: "tcm:58-1-16",
                                                Title: "Hero"
                                            }
                                        }
                                    ]
                                }
                            }
                        }
                    }
                }, "/index.html");
            });

            it("should extract page content from the GraphQL rawContent envelope", function() {
                expectDeepSubset(response, {
                    id: "/index.html",
                    schema: "Pages",
                    data: {
                        RevisionDate: "2025-10-06T20:24:57.203Z",
                        ComponentPresentations: [
                            {
                                Component: {
                                    Fields: {},
                                    MetadataFields: {},
                                    Id: "tcm:58-1-16",
                                    Title: "Hero"
                                },
                                OrderOnPage: 0
                            }
                        ]
                    }
                });
            });
        });

        context("[Success] Sequential Component Presentation Order", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Id: "tcm:58-1-16",
                                    Title: "First Component"
                                },
                                OrderOnPage: 0
                            },
                            {
                                Component: {
                                    Id: "tcm:58-2-16",
                                    Title: "Second Component"
                                },
                                OrderOnPage: 0
                            }
                        ]
                    }
                }, "/index.html");
            });

            it("should derive order from the component presentation position", function() {
                const componentPresentations = componentPresentationsOrEmpty(response);
                expectDeepSubset(componentPresentations.map((componentPresentation) => componentPresentation.OrderOnPage), [0, 1]);
            });
        });

        context("[Success] Component Template", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Fields: {},
                                    MetadataFields: {},
                                    Id: "tcm:58-1-16",
                                    Title: "Hero"
                                },
                                ComponentTemplate: {
                                    OutputFormat: "ASCX WebControl",
                                    RevisionDate: "2024-08-22T18:40:23.427Z",
                                    MetadataFields: {
                                        attributes: {
                                            Name: "attributes",
                                            Values: [],
                                            NumericValues: [],
                                            DateTimeValues: [],
                                            LinkedComponentValues: [],
                                            EmbeddedValues: [
                                                {
                                                    key: {
                                                        Name: "key",
                                                        Values: ["type"],
                                                        NumericValues: [],
                                                        DateTimeValues: [],
                                                        LinkedComponentValues: [],
                                                        FieldType: 0,
                                                        KeywordValues: []
                                                    },
                                                    value: {
                                                        Name: "value",
                                                        Values: ["hero"],
                                                        NumericValues: [],
                                                        DateTimeValues: [],
                                                        LinkedComponentValues: [],
                                                        KeywordValues: []
                                                    },
                                                    enabled: {
                                                        Name: "enabled",
                                                        Values: [true],
                                                        FieldType: 3,
                                                        KeywordValues: []
                                                    }
                                                }
                                            ],
                                            EmbeddedSchema: { Id: "embedded-schema-id" },
                                            FieldType: 4,
                                            KeywordValues: []
                                        }
                                    },
                                    Folder: { Id: "folder-id" },
                                    Publication: { Id: "publication-id" },
                                    OwningPublication: { Id: "owning-publication-id" },
                                    Id: "tcm:58-2-32",
                                    Title: "Hero Template"
                                },
                                IsDynamic: true,
                                OrderOnPage: 0
                            }
                        ]
                    }
                }, "/index.html");
            });

            it("should copy component template fields", function() {
                const componentTemplate = componentPresentationsOrEmpty(response)[0].ComponentTemplate;
                expectDeepSubset(componentTemplate, {
                    RevisionDate: "2024-08-22T18:40:23.427Z",
                    MetadataFields: {
                        attributes: {
                            Name: "attributes",
                            Values: [],
                            EmbeddedValues: [
                                {
                                    key: {
                                        Name: "key",
                                        Values: ["type"],
                                        FieldType: 0,
                                        KeywordValues: []
                                    },
                                    value: {
                                        Name: "value",
                                        Values: ["hero"],
                                        FieldType: 0,
                                        KeywordValues: []
                                    },
                                    enabled: {
                                        Name: "enabled",
                                        Values: [true],
                                        FieldType: 3,
                                        KeywordValues: []
                                    }
                                }
                            ],
                            FieldType: 4,
                            KeywordValues: []
                        }
                    },
                    Id: "tcm:58-2-32",
                    Title: "Hero Template"
                });
            });
        });

        context("[Failure] Raw Content Is Not An Object", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten(undefined, "/index.html");
            });

            it("should return undefined", function() {
                expect(response).to.equal(undefined);
            });
        });

        context("[Success] Direct Page Content", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    RevisionDate: "2025-10-06T20:24:57.203Z",
                    Filename: "direct-page"
                }, "/direct-page.html");
            });

            it("should return direct page content", function() {
                expectDeepSubset(response, {
                    id: "/direct-page.html",
                    schema: "Pages",
                    data: {
                        RevisionDate: "2025-10-06T20:24:57.203Z",
                        Filename: "direct-page"
                    }
                });
            });
        });

        context("[Success] Non String Revision Date", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        RevisionDate: 1,
                        Filename: "direct-page"
                    }
                }, "/direct-page.html");
            });

            it("should preserve the source revision date value", function() {
                expect(response?.data.RevisionDate).to.equal(1);
            });
        });

        context("[Success] Page Publication", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        Publication: {
                            ExtraField: "ignored"
                        }
                    }
                }, "/index.html");
            });

            it("should copy only supported publication fields", function() {
                expectDeepSubset(response?.data.Publication, {
                    Id: "",
                    Title: ""
                });
            });
        });

        context("[Success] Page Metadata Fields", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        MetadataFields: {
                            Theme: {
                                Values: [],
                                FieldType: 3,
                                KeywordValues: [{}]
                            },
                            DigitaData: {
                                EmbeddedValues: [
                                    {
                                        pageID: {
                                            Values: []
                                        }
                                    }
                                ],
                                EmbeddedSchema: {},
                                FieldType: 4,
                                KeywordValues: []
                            }
                        }
                    }
                }, "/index.html");
            });

            it("should preserve page metadata field structure", function() {
                expectDeepSubset(response?.data.MetadataFields, {
                    Theme: {
                        Name: "Theme",
                        Values: [],
                        NumericValues: [],
                        DateTimeValues: [],
                        LinkedComponentValues: [],
                        FieldType: 3,
                        KeywordValues: [
                            {
                                IsRoot: "",
                                IsAbstract: "",
                                Description: "",
                                Key: "",
                                TaxonomyId: "",
                                Path: "",
                                RelatedKeywords: [],
                                ParentKeywords: [],
                                MetadataFields: {},
                                Id: "",
                                Title: ""
                            }
                        ]
                    },
                    DigitaData: {
                        Name: "DigitaData",
                        Values: [],
                        NumericValues: [],
                        DateTimeValues: [],
                        LinkedComponentValues: [],
                        EmbeddedValues: [
                            {
                                pageID: {
                                    Name: "pageID",
                                    Values: [],
                                    NumericValues: [],
                                    DateTimeValues: [],
                                    LinkedComponentValues: [],
                                    FieldType: 0,
                                    KeywordValues: []
                                }
                            }
                        ],
                        EmbeddedSchema: {
                            Folder: {
                                PublicationId: "",
                                Id: "",
                                Title: ""
                            },
                            RootElementName: "",
                            Publication: {
                                Id: "",
                                Title: ""
                            },
                            Id: "",
                            Title: ""
                        },
                        FieldType: 4,
                        KeywordValues: []
                    }
                });
            });
        });

        context("[Success] Raw Content Property Envelope", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    rawContent: {
                        data: {
                            Title: "Raw Content Page"
                        }
                    }
                }, "/raw-content.html");
            });

            it("should extract content from the rawContent property", function() {
                expectDeepSubset(response, {
                    id: "/raw-content.html",
                    schema: "Pages",
                    data: {
                        Title: "Raw Content Page"
                    }
                });
            });
        });

        context("[Success] Nested Component Presentation Values", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        ComponentPresentations: [
                            "ignored",
                            {
                                Component: "invalid-component",
                                ComponentTemplate: "invalid-template",
                                Regions: [
                                    {
                                        Name: "Main",
                                        Items: [
                                            {
                                                Title: "Nested item"
                                            }
                                        ]
                                    }
                                ]
                            }
                        ]
                    }
                }, "/nested.html");
            });

            it("should copy nested presentation values and skip invalid presentation entries", function() {
                expectDeepSubset(componentPresentationsOrEmpty(response), [
                    {
                        Component: undefined,
                        ComponentTemplate: undefined,
                        OrderOnPage: 0
                    }
                ]);
            });
        });

        context("[Success] Linked Component Supporting Fields", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Fields: {
                                        keywordItem: {
                                            Name: "keywordItem",
                                            Values: ["Keyword"],
                                            FieldType: 3,
                                            KeywordValues: [
                                                {
                                                    Id: "keyword-id",
                                                    Title: "Keyword"
                                                }
                                            ]
                                        },
                                        relatedItem: {
                                            Name: "relatedItem",
                                            Values: ["tcm:58-10-16"],
                                            FieldType: 5,
                                            LinkedComponentValues: [
                                                "ignored",
                                                {
                                                    Folder: {
                                                        PublicationId: "folder-publication-id",
                                                        Id: "folder-id",
                                                        Title: "Folder",
                                                        ExtraField: "ignored"
                                                    },
                                                    Publication: {
                                                        Id: "publication-id",
                                                        Title: "Publication",
                                                        ExtraField: "ignored"
                                                    },
                                                    OwningPublication: {
                                                        Id: "owning-publication-id",
                                                        Title: "Owning Publication",
                                                        ExtraField: "ignored"
                                                    },
                                                    Categories: [
                                                        "ignored",
                                                        {
                                                            Keywords: ["keyword-text"],
                                                            Id: "category-id",
                                                            Title: "Category",
                                                            ExtraField: "ignored"
                                                        }
                                                    ],
                                                    Id: "tcm:58-10-16",
                                                    Title: "Linked Component"
                                                }
                                            ]
                                        }
                                    }
                                }
                            }
                        ]
                    }
                }, "/linked.html");
            });

            it("should copy linked component fields for normal component fields", function() {
                const keywordField = componentPresentationsOrEmpty(response)[0].Component?.Fields?.keywordItem;
                expectDeepSubset(keywordField, {
                    Name: "keywordItem",
                    Values: ["Keyword"],
                    FieldType: 3,
                    KeywordValues: [
                        {
                            Id: "keyword-id",
                            Title: "Keyword"
                        }
                    ]
                });

                const field = componentPresentationsOrEmpty(response)[0].Component?.Fields?.relatedItem;
                expectDeepSubset(field, {
                    Name: "relatedItem",
                    Values: ["tcm:58-10-16"],
                    FieldType: 5,
                    LinkedComponentValues: [
                        {
                            Id: "tcm:58-10-16",
                            Title: "Linked Component"
                        }
                    ]
                });
            });
        });

        context("[Success] Page Metadata With Embedded Schema And Keywords", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        MetadataFields: {
                            PlainValue: "plain-value",
                            SchemaOnly: {
                                EmbeddedSchema: {
                                    Folder: {
                                        PublicationId: "folder-publication-id",
                                        Publication: {
                                            Id: "folder-publication-id",
                                            Title: "Folder Publication"
                                        },
                                        OwningPublication: {
                                            Id: "folder-owning-publication-id",
                                            Title: "Folder Owning Publication"
                                        },
                                        Id: "folder-id",
                                        Title: "Folder",
                                        ExtraField: "ignored"
                                    },
                                    RootElementName: "Metadata",
                                    Publication: {
                                        Id: "publication-id",
                                        Title: "Publication",
                                        ExtraField: "ignored"
                                    },
                                    Id: "schema-id",
                                    Title: "Schema",
                                    ExtraField: "ignored"
                                },
                                FieldType: 4
                            },
                            EmbeddedWithoutSchema: {
                                EmbeddedValues: ["embedded-text"]
                            },
                            KeywordText: {
                                KeywordValues: ["keyword-text"]
                            },
                            Complete: {
                                Name: "Complete",
                                Values: ["Value"],
                                NumericValues: [1],
                                DateTimeValues: ["2025-01-01T00:00:00.000Z"],
                                LinkedComponentValues: [
                                    {
                                        Schema: {
                                            Folder: {
                                                Publication: {
                                                    Id: "schema-folder-publication-id",
                                                    Title: "Schema Folder Publication"
                                                },
                                                OwningPublication: {
                                                    Id: "schema-folder-owning-publication-id",
                                                    Title: "Schema Folder Owning Publication"
                                                }
                                            },
                                            Publication: {
                                                Id: "schema-publication-id",
                                                Title: "Schema Publication"
                                            },
                                            OwningPublication: {
                                                Id: "schema-owning-publication-id",
                                                Title: "Schema Owning Publication"
                                            }
                                        },
                                        Folder: {
                                            PublicationId: "folder-publication-id",
                                            Publication: {
                                                Id: "folder-publication-id",
                                                Title: "Folder Publication"
                                            },
                                            OwningPublication: {
                                                Id: "folder-owning-publication-id",
                                                Title: "Folder Owning Publication"
                                            }
                                        },
                                        Categories: [
                                            {
                                                PublicationId: "category-publication-id",
                                                Publication: {
                                                    Id: "category-publication-id",
                                                    Title: "Category Publication"
                                                },
                                                OwningPublication: {
                                                    Id: "category-owning-publication-id",
                                                    Title: "Category Owning Publication"
                                                },
                                                Keywords: [
                                                    {
                                                        PublicationId: "keyword-publication-id",
                                                        Publication: {
                                                            Id: "keyword-publication-id",
                                                            Title: "Keyword Publication"
                                                        },
                                                        OwningPublication: {
                                                            Id: "keyword-owning-publication-id",
                                                            Title: "Keyword Owning Publication"
                                                        }
                                                    }
                                                ]
                                            }
                                        ],
                                        Id: "linked-id"
                                    }
                                ],
                                FieldType: 3,
                                CategoryName: "Category",
                                CategoryId: "category-id",
                                XPath: "/Metadata/Complete",
                                KeywordValues: [
                                    {
                                        IsRoot: true,
                                        IsAbstract: false,
                                        Description: "Description",
                                        Key: "key",
                                        TaxonomyId: "taxonomy-id",
                                        Path: "/Path",
                                        RelatedKeywords: [{ Id: "related-id" }],
                                        ParentKeywords: [{ Id: "parent-id" }],
                                        MetadataFields: { meta: "value" },
                                        MetadataSchema: {
                                            Publication: {
                                                Id: "keyword-schema-publication-id",
                                                Title: "Keyword Schema Publication"
                                            },
                                            OwningPublication: {
                                                Id: "keyword-schema-owning-publication-id",
                                                Title: "Keyword Schema Owning Publication"
                                            }
                                        },
                                        PublicationId: "keyword-publication-id",
                                        Publication: {
                                            Id: "keyword-publication-id",
                                            Title: "Keyword Publication"
                                        },
                                        OwningPublication: {
                                            Id: "keyword-owning-publication-id",
                                            Title: "Keyword Owning Publication"
                                        },
                                        Id: "keyword-id",
                                        Title: "Keyword"
                                    }
                                ]
                            }
                        }
                    }
                }, "/metadata.html");
            });

            it("should preserve page metadata fields and defaults", function() {
                expectDeepSubset(response?.data.MetadataFields, {
                    PlainValue: "plain-value",
                    SchemaOnly: {
                        Name: "SchemaOnly",
                        Values: [],
                        NumericValues: [],
                        DateTimeValues: [],
                        LinkedComponentValues: [],
                        EmbeddedSchema: {
                            Folder: {
                                PublicationId: "folder-publication-id",
                                Id: "folder-id",
                                Title: "Folder"
                            },
                            RootElementName: "Metadata",
                            Publication: {
                                Id: "publication-id",
                                Title: "Publication"
                            },
                            Id: "schema-id",
                            Title: "Schema"
                        },
                        FieldType: 4,
                        KeywordValues: []
                    },
                    EmbeddedWithoutSchema: {
                        Name: "EmbeddedWithoutSchema",
                        Values: [],
                        NumericValues: [],
                        DateTimeValues: [],
                        LinkedComponentValues: [],
                        EmbeddedValues: ["embedded-text"],
                        FieldType: 0,
                        KeywordValues: []
                    },
                    KeywordText: {
                        Name: "KeywordText",
                        Values: [],
                        NumericValues: [],
                        DateTimeValues: [],
                        LinkedComponentValues: [],
                        FieldType: 0,
                        KeywordValues: ["keyword-text"]
                    },
                    Complete: {
                        Name: "Complete",
                        Values: ["Value"],
                        NumericValues: [1],
                        DateTimeValues: ["2025-01-01T00:00:00.000Z"],
                        LinkedComponentValues: [
                            {
                                Schema: {
                                    Folder: {
                                        PublicationId: "",
                                        Id: "",
                                        Title: ""
                                    },
                                    Publication: {
                                        Id: "schema-publication-id",
                                        Title: "Schema Publication"
                                    },
                                    Id: "",
                                    Title: ""
                                },
                                Folder: {
                                    PublicationId: "folder-publication-id"
                                },
                                Categories: [
                                    {
                                        Keywords: [
                                            {}
                                        ]
                                    }
                                ],
                                Id: "linked-id"
                            }
                        ],
                        FieldType: 3,
                        CategoryName: "Category",
                        CategoryId: "category-id",
                        XPath: "/Metadata/Complete",
                        KeywordValues: [
                            {
                                IsRoot: true,
                                IsAbstract: false,
                                Description: "Description",
                                Key: "key",
                                TaxonomyId: "taxonomy-id",
                                Path: "/Path",
                                RelatedKeywords: [{ Id: "related-id" }],
                                ParentKeywords: [{ Id: "parent-id" }],
                                MetadataFields: { meta: "value" },
                                Id: "keyword-id",
                                Title: "Keyword"
                            }
                        ]
                    }
                });
            });
        });

        context("[Success] Component Fields With Embedded And Keyword Values", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Fields: {
                                        PlainValue: "plain-value",
                                        Simple: {
                                            Name: "Simple",
                                            Values: ["Value"]
                                        },
                                        shortDescription: {
                                            Name: "shortDescription",
                                            Values: ["Universal\\'s holiday package has \\\"free\\\" parking", 2]
                                        },
                                        description: {
                                            Name: "description",
                                            Values: [
                                                "Universal Orlando in <a xlink:href=\"tcm:58-64801\" title=\"UO Home Page\" xlink:title=\"UO Home Page - SEO Page Metadata\" xmlns=\"http://www.w3.org/1999/xhtml\" xmlns:xlink=\"http://www.w3.org/1999/xlink\">Florida</a>"
                                            ]
                                        },
                                        richDescription: {
                                            Name: "richDescription",
                                            Values: [
                                                "Universal Orlando in <a xlink:href=\"tcm:58-64801\" title=\"UO Home Page\" xlink:title=\"UO Home Page - SEO Page Metadata\" xmlns=\"http://www.w3.org/1999/xhtml\" xmlns:xlink=\"http://www.w3.org/1999/xlink\">Florida</a>",
                                                "Universal Orlando in <a xlink:href=\"tcm:58-64802\">Florida</a>"
                                            ]
                                        },
                                        plainAnchorDescription: {
                                            Name: "plainAnchorDescription",
                                            Values: [
                                                "Universal Orlando in <a href=\"/uor/en/us/index.html\" target=\"_self\">Florida</a>",
                                                "Download <a xlink:href=\"tcm:58-64801\" xmlns=\"http://www.w3.org/1999/xhtml\" " +
                                                "xmlns:xlink=\"http://www.w3.org/1999/xlink\" " +
                                                "xlink:title=\"Mobile App Landing Page Asset - SEO Page Metadata\">Mobile App</a> or " +
                                                "<a href=\"https://example.com\" xmlns=\"http://www.w3.org/1999/xhtml\">Menu</a>"
                                            ]
                                        },
                                        EmbeddedText: {
                                            Name: "EmbeddedText",
                                            Values: [],
                                            EmbeddedValues: ["embedded-text"]
                                        },
                                        MediaWithoutKeywords: {
                                            Name: "MediaWithoutKeywords",
                                            Values: [],
                                            FieldType: 5,
                                            KeywordValues: []
                                        },
                                        MixedKeywords: {
                                            Name: "MixedKeywords",
                                            Values: [],
                                            FieldType: 3,
                                            KeywordValues: [
                                                "ignored",
                                                {
                                                    MetadataFields: {
                                                        attributes: {
                                                            Name: "attributes",
                                                            Values: [],
                                                            EmbeddedSchema: {
                                                                Folder: {
                                                                    PublicationId: "tcm:0-58-1",
                                                                    Id: "schema-folder-id",
                                                                    Title: "Embedded Schemas"
                                                                },
                                                                RootElementName: "GDSTemplateMetaAttributes",
                                                                Publication: {
                                                                    Id: "tcm:0-58-1",
                                                                    Title: "060 UO.com Website (EN-US)"
                                                                },
                                                                Id: "embedded-schema-id",
                                                                Title: "GDS - Template Meta Attributes"
                                                            },
                                                            EmbeddedValues: [
                                                                {
                                                                    key: {
                                                                        Name: "key",
                                                                        Values: ["type"]
                                                                    },
                                                                    value: {
                                                                        Name: "value",
                                                                        Values: ["center"]
                                                                    }
                                                                }
                                                            ],
                                                            FieldType: 4
                                                        }
                                                    },
                                                    Title: "Keyword"
                                                }
                                            ]
                                        },
                                        NonArrayValues: {
                                            Name: "NonArrayValues",
                                            Values: "not-array",
                                            NumericValues: [],
                                            DateTimeValues: []
                                        }
                                    }
                                }
                            }
                        ]
                    }
                }, "/component-fields.html", {
                    "tcm:58-64801": "/uor/en/us/index.html"
                });
            });

            it("should copy component fields and omit empty media keywords", function() {
                expectDeepSubset(componentPresentationsOrEmpty(response)[0].Component?.Fields, {
                    PlainValue: "plain-value",
                    Simple: {
                        Name: "Simple",
                        Values: ["Value"],
                        FieldType: 0
                    },
                    shortDescription: {
                        Name: "shortDescription",
                        Values: ["Universal's holiday package has \"free\" parking", 2],
                        FieldType: 0
                    },
                    description: {
                        Name: "description",
                        Values: [
                            "Universal Orlando in <a title=\"UO Home Page\"     href=\"/uor/en/us/index.html\" target=\"_self\">Florida</a>"
                        ],
                        FieldType: 0
                    },
                    richDescription: {
                        Name: "richDescription",
                        Values: [
                            "Universal Orlando in <a title=\"UO Home Page\"     href=\"/uor/en/us/index.html\" target=\"_self\">Florida</a>",
                            "Universal Orlando in <a     href=\"tcm:58-64802\" target=\"_self\">Florida</a>"
                        ],
                        FieldType: 0
                    },
                    plainAnchorDescription: {
                        Name: "plainAnchorDescription",
                        Values: [
                            "Universal Orlando in <a href=\"/uor/en/us/index.html\" target=\"_self\">Florida</a>",
                            "Download <a     href=\"/uor/en/us/index.html\" target=\"_self\">Mobile App</a> or <a href=\"https://example.com\">Menu</a>"
                        ],
                        FieldType: 0
                    },
                    EmbeddedText: {
                        Name: "EmbeddedText",
                        Values: [],
                        EmbeddedValues: ["embedded-text"],
                        FieldType: 0
                    },
                    MediaWithoutKeywords: {
                        Name: "MediaWithoutKeywords",
                        Values: [],
                        FieldType: 5
                    },
                    MixedKeywords: {
                        Name: "MixedKeywords",
                        Values: [],
                        FieldType: 3,
                        KeywordValues: [
                            {
                                MetadataFields: {
                                    attributes: {
                                        EmbeddedValues: [
                                            {
                                                key: {
                                                    Name: "key",
                                                    Values: ["type"]
                                                },
                                                value: {
                                                    Name: "value",
                                                    Values: ["center"]
                                                }
                                            }
                                        ],
                                        FieldType: 4
                                    }
                                },
                                Title: "Keyword"
                            }
                        ]
                    },
                    NonArrayValues: {
                        Name: "NonArrayValues",
                        Values: [],
                        FieldType: 0
                    }
                });
            });
        });

        context("[Success] Component Field Keyword Metadata Defaults", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Fields: {
                                        featureList: {
                                            Name: "featureList",
                                            Values: [],
                                            FieldType: 3,
                                            KeywordValues: [
                                                {
                                                    MetadataFields: {
                                                        attributes: {
                                                            Name: "attributes",
                                                            Values: [],
                                                            EmbeddedSchema: {
                                                                Folder: {
                                                                    PublicationId: "tcm:0-58-1",
                                                                    Id: "schema-folder-id",
                                                                    Title: "Embedded Schemas"
                                                                },
                                                                RootElementName: "GDSTemplateMetaAttributes",
                                                                Publication: {
                                                                    Id: "tcm:0-58-1",
                                                                    Title: "060 UO.com Website (EN-US)"
                                                                },
                                                                Id: "embedded-schema-id",
                                                                Title: "GDS - Template Meta Attributes"
                                                            },
                                                            EmbeddedValues: [
                                                                {
                                                                    key: {
                                                                        Name: "key",
                                                                        Values: ["type"]
                                                                    },
                                                                    value: {
                                                                        Name: "value",
                                                                        Values: ["center"]
                                                                    }
                                                                }
                                                            ],
                                                            FieldType: 4
                                                        }
                                                    },
                                                    Title: "Feature List Keyword"
                                                }
                                            ]
                                        },
                                        AttractionLocation: {
                                            Name: "AttractionLocation",
                                            Values: [],
                                            FieldType: 3,
                                            KeywordValues: [
                                                {
                                                    MetadataFields: {
                                                        location: {
                                                            Name: "location",
                                                            Values: ["Park"],
                                                            FieldType: 0
                                                        }
                                                    },
                                                    Title: "Location Keyword"
                                                }
                                            ]
                                        },
                                        standardKeyword: {
                                            Name: "standardKeyword",
                                            Values: [],
                                            FieldType: 3,
                                            KeywordValues: [
                                                {
                                                    MetadataFields: {
                                                        location: {
                                                            Name: "location",
                                                            Values: ["Park"],
                                                            FieldType: 0
                                                        }
                                                    },
                                                    Title: "Standard Keyword"
                                                }
                                            ]
                                        }
                                    }
                                }
                            }
                        ]
                    }
                }, "/component-field-keyword-defaults.html");
            });

            it("should preserve keyword metadata defaults for allowlisted component fields", function() {
                const fields = componentPresentationsOrEmpty(response)[0].Component?.Fields;
                expectDeepSubset(fields?.featureList, {
                    KeywordValues: [
                        {
                            MetadataFields: {
                                attributes: {
                                    Values: [],
                                    NumericValues: [],
                                    DateTimeValues: [],
                                    LinkedComponentValues: [],
                                    EmbeddedValues: [
                                        {
                                            key: {
                                                Values: ["type"]
                                            },
                                            value: {
                                                Values: ["center"]
                                            }
                                        }
                                    ],
                                    EmbeddedSchema: {
                                        Folder: {
                                            PublicationId: "tcm:0-58-1",
                                            Id: "schema-folder-id",
                                            Title: "Embedded Schemas"
                                        },
                                        RootElementName: "GDSTemplateMetaAttributes",
                                        Publication: {
                                            Id: "tcm:0-58-1",
                                            Title: "060 UO.com Website (EN-US)"
                                        },
                                        Id: "embedded-schema-id",
                                        Title: "GDS - Template Meta Attributes"
                                    },
                                    FieldType: 4
                                }
                            },
                            Title: "Feature List Keyword"
                        }
                    ]
                });
                expectDeepSubset(fields?.AttractionLocation, {
                    KeywordValues: [
                        {
                            MetadataFields: {
                                location: {
                                    Values: ["Park"],
                                    NumericValues: [],
                                    DateTimeValues: [],
                                    LinkedComponentValues: [],
                                    FieldType: 0
                                }
                            },
                            Title: "Location Keyword"
                        }
                    ]
                });
            });
        });

        context("[Success] Component Metadata With Embedded Fields", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    MetadataFields: {
                                        PlainValue: "plain-value",
                                        NoKeywords: {},
                                        Defaults: {
                                            Values: "not-array",
                                            NumericValues: "not-array",
                                            DateTimeValues: "not-array",
                                            LinkedComponentValues: "not-array",
                                            EmbeddedValues: ["embedded-text"],
                                            EmbeddedSchema: {
                                                Folder: {
                                                    PublicationId: "folder-publication-id",
                                                    Id: "folder-id",
                                                    Title: "Folder",
                                                    ExtraField: "ignored"
                                                },
                                                Publication: {
                                                    Id: "publication-id",
                                                    Title: "Publication",
                                                    ExtraField: "ignored"
                                                },
                                                Id: "schema-id",
                                                Title: "Schema"
                                            },
                                            KeywordValues: [
                                                "keyword-text",
                                                {
                                                    Title: "Keyword"
                                                }
                                            ]
                                        }
                                    }
                                }
                            }
                        ]
                    }
                }, "/component-metadata.html");
            });

            it("should copy component metadata fields and defaults", function() {
                expectDeepSubset(componentPresentationsOrEmpty(response)[0].Component?.MetadataFields, {
                    PlainValue: "plain-value",
                    NoKeywords: {
                        Name: "",
                        Values: [],
                        FieldType: 0
                    },
                    Defaults: {
                        Name: "",
                        Values: [],
                        EmbeddedValues: ["embedded-text"],
                        FieldType: 0,
                        KeywordValues: [
                            {
                                Title: "Keyword"
                            }
                        ]
                    }
                });
            });
        });

        context("[Success] Page Metadata Linked Components", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        MetadataFields: {
                            RelatedContent: {
                                Values: ["tcm:58-20-16"],
                                FieldType: 5,
                                LinkedComponentValues: [
                                    {
                                        ResolvedUrl: "/linked-page",
                                        Schema: {
                                            Folder: {
                                                PublicationId: "schema-folder-publication-id",
                                                Id: "schema-folder-id",
                                                Title: "Schema Folder"
                                            },
                                            RootElementName: "Content",
                                            Publication: {
                                                Id: "schema-publication-id",
                                                Title: "Schema Publication"
                                            },
                                            Id: "schema-id",
                                            Title: "Schema"
                                        },
                                        Folder: {
                                            PublicationId: "folder-publication-id",
                                            Id: "folder-id",
                                            Title: "Folder",
                                            ExtraField: "ignored"
                                        },
                                        Categories: [
                                            "ignored",
                                            {
                                                Keywords: [
                                                    {
                                                        PublicationId: "keyword-publication-id",
                                                        Publication: {
                                                            Id: "keyword-publication-id",
                                                            Title: "Keyword Publication"
                                                        },
                                                        OwningPublication: {
                                                            Id: "keyword-owning-publication-id",
                                                            Title: "Keyword Owning Publication"
                                                        },
                                                        Id: "keyword-id",
                                                        Title: "Keyword",
                                                        ExtraField: "ignored"
                                                    }
                                                ],
                                                PublicationId: "category-publication-id",
                                                Publication: {
                                                    Id: "category-publication-id",
                                                    Title: "Category Publication"
                                                },
                                                OwningPublication: {
                                                    Id: "category-owning-publication-id",
                                                    Title: "Category Owning Publication"
                                                },
                                                Id: "category-id",
                                                Title: "Category",
                                                ExtraField: "ignored"
                                            }
                                        ],
                                        Publication: {
                                            Id: "publication-id",
                                            Title: "Publication",
                                            ExtraField: "ignored"
                                        },
                                        OwningPublication: {
                                            Id: "owning-publication-id",
                                            Title: "Owning Publication",
                                            ExtraField: "ignored"
                                        },
                                        Id: "tcm:58-20-16",
                                        Title: "Linked Metadata Component"
                                    }
                                ]
                            }
                        }
                    }
                }, "/metadata-linked.html");
            });

            it("should retain supporting fields for page metadata linked components", function() {
                expectDeepSubset(response?.data.MetadataFields?.RelatedContent, {
                    Name: "RelatedContent",
                    Values: ["tcm:58-20-16"],
                    NumericValues: [],
                    DateTimeValues: [],
                    LinkedComponentValues: [
                        {
                            ResolvedUrl: "/linked-page",
                            Schema: {
                                Folder: {
                                    PublicationId: "schema-folder-publication-id",
                                    Id: "schema-folder-id",
                                    Title: "Schema Folder"
                                },
                                RootElementName: "Content",
                                Publication: {
                                    Id: "schema-publication-id",
                                    Title: "Schema Publication"
                                },
                                Id: "schema-id",
                                Title: "Schema"
                            },
                            Folder: {
                                PublicationId: "folder-publication-id",
                                Id: "folder-id",
                                Title: "Folder"
                            },
                            Categories: [
                                {
                                    Keywords: [
                                        {
                                            Id: "keyword-id",
                                            Title: "Keyword"
                                        }
                                    ],
                                    Id: "category-id",
                                    Title: "Category"
                                }
                            ],
                            Publication: {
                                Id: "publication-id",
                                Title: "Publication"
                            },
                            OwningPublication: {
                                Id: "owning-publication-id",
                                Title: "Owning Publication"
                            },
                            Id: "tcm:58-20-16",
                            Title: "Linked Metadata Component"
                        }
                    ],
                    FieldType: 5,
                    KeywordValues: []
                });
            });
        });

        context("[Success] Page Categories", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        Categories: [
                            {
                                Keywords: [
                                    {
                                        IsRoot: false,
                                        IsAbstract: false,
                                        Description: "Default Theme",
                                        Key: "theme-default",
                                        TaxonomyId: "taxonomy-id",
                                        Path: "/Default Theme",
                                        RelatedKeywords: [],
                                        ParentKeywords: [],
                                        MetadataFields: {},
                                        Id: "keyword-id",
                                        Title: "Default Theme"
                                    }
                                ],
                                Id: "category-id",
                                Title: "GDS - Page Themes"
                            }
                        ]
                    }
                }, "/page-categories.html");
            });

            it("should default missing page category publication fields to null", function() {
                expect(response?.data.Categories).to.equal(undefined);
            });
        });

        context("[Success] Component Category Keywords", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Categories: [
                                        {
                                            PublicationId: "category-publication-id",
                                            Publication: {
                                                Id: "category-publication-id",
                                                Title: "Category Publication"
                                            },
                                            OwningPublication: {
                                                Id: "category-owning-publication-id",
                                                Title: "Category Owning Publication"
                                            },
                                            Keywords: [
                                                "keyword-text",
                                                {
                                                    PublicationId: "keyword-publication-id",
                                                    Publication: {
                                                        Id: "keyword-publication-id",
                                                        Title: "Keyword Publication"
                                                    },
                                                    OwningPublication: {
                                                        Id: "keyword-owning-publication-id",
                                                        Title: "Keyword Owning Publication"
                                                    },
                                                    Id: "keyword-id",
                                                    Title: "Keyword"
                                                }
                                            ],
                                            Id: "category-id",
                                            Title: "Category"
                                        }
                                    ]
                                }
                            }
                        ]
                    }
                }, "/primitive-keyword.html");
            });

            it("should keep string keyword values unchanged", function() {
                expectDeepSubset(componentPresentationsOrEmpty(response)[0].Component?.Categories, [
                    {
                        Keywords: [
                            "keyword-text",
                            {
                                Id: "keyword-id",
                                Title: "Keyword"
                            }
                        ],
                        Id: "category-id",
                        Title: "Category"
                    }
                ]);
            });
        });

        context("[Success] Component Categories", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;

            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Schema: {
                                        RootElementName: "GDSUtilitySection"
                                    },
                                    Categories: [
                                        {
                                            Keywords: [],
                                            Id: "tcm:58-7085-512",
                                            Title: "GDS - Page Themes"
                                        },
                                        {
                                            Keywords: [],
                                            Id: "different-category-id",
                                            Title: "GDS - Page Themes"
                                        },
                                        {
                                            Keywords: [],
                                            Id: "tcm:58-7085-512",
                                            Title: "Different Category"
                                        },
                                        {
                                            Id: "tcm:58-7085-512",
                                            Title: "GDS - Page Themes"
                                        },
                                        {
                                            Keywords: [
                                                {
                                                    Id: "keyword-id",
                                                    Title: "Theme Keyword"
                                                }
                                            ],
                                            Id: "tcm:58-7085-512",
                                            Title: "GDS - Page Themes"
                                        }
                                    ]
                                }
                            }
                        ]
                    }
                }, "/gds-utility-section.html");
            });

            it("should copy component categories without schema-specific filtering", function() {
                expectDeepSubset(componentPresentationsOrEmpty(response)[0].Component?.Categories, [
                    {
                        Keywords: [],
                        Id: "tcm:58-7085-512",
                        Title: "GDS - Page Themes"
                    },
                    {
                        Keywords: [],
                        Id: "different-category-id",
                        Title: "GDS - Page Themes"
                    },
                    {
                        Keywords: [],
                        Id: "tcm:58-7085-512",
                        Title: "Different Category"
                    },
                    {
                        Id: "tcm:58-7085-512",
                        Title: "GDS - Page Themes"
                    },
                    {
                        Keywords: [
                            {
                                Id: "keyword-id",
                                Title: "Theme Keyword"
                            }
                        ],
                        Id: "tcm:58-7085-512",
                        Title: "GDS - Page Themes"
                    }
                ]);
            });
        });

        context("[Success] Component Template Metadata Fields", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        ComponentPresentations: [
                            {
                                ComponentTemplate: {
                                    MetadataFields: {
                                        PlainValue: "plain-value",
                                        Defaults: {},
                                        EmbeddedText: {
                                            EmbeddedValues: ["embedded-text"]
                                        }
                                    }
                                }
                            }
                        ]
                    }
                }, "/component-template.html");
            });

            it("should copy component template metadata fields and defaults", function() {
                expectDeepSubset(componentPresentationsOrEmpty(response)[0].ComponentTemplate?.MetadataFields, {
                    PlainValue: "plain-value",
                    Defaults: {
                        Name: "",
                        Values: [],
                        FieldType: 0,
                        KeywordValues: []
                    },
                    EmbeddedText: {
                        Name: "",
                        Values: [],
                        EmbeddedValues: ["embedded-text"],
                        FieldType: 0,
                        KeywordValues: []
                    }
                });
            });
        });

        context("[Success] Coverage Edge Cases", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        MetadataFields: {
                            linkedWithoutSchema: {
                                Name: "linkedWithoutSchema",
                                Values: [],
                                LinkedComponentValues: [
                                    {
                                        Id: "tcm:58-500-16",
                                        Title: "Linked Without Schema",
                                        Folder: {
                                            PublicationId: "folder-publication-id",
                                            Id: "folder-id",
                                            Title: "Folder",
                                            ExtraField: "ignored"
                                        },
                                        Publication: {
                                            Id: "publication-id",
                                            Title: "Publication",
                                            ExtraField: "ignored"
                                        },
                                        Multimedia: {
                                            Url: "/linked.jpg",
                                            MimeType: "image/jpeg",
                                            FileName: "linked.jpg",
                                            FileExtension: "jpg",
                                            Size: 123,
                                            Width: 640,
                                            Height: 480,
                                            ExtraField: "ignored"
                                        },
                                        Fields: {
                                            mediaField: {
                                                Name: "mediaField",
                                                Values: [],
                                                FieldType: 5,
                                                KeywordValues: []
                                            }
                                        },
                                        MetadataFields: {
                                            metadataKeyword: {
                                                Name: "metadataKeyword",
                                                Values: [],
                                                EmbeddedSchema: {
                                                    Folder: {
                                                        PublicationId: "schema-folder-publication-id",
                                                        Id: "schema-folder-id",
                                                        Title: "Schema Folder",
                                                        ExtraField: "ignored"
                                                    },
                                                    RootElementName: "LinkedMetadata",
                                                    Publication: {
                                                        Id: "schema-publication-id",
                                                        Title: "Schema Publication",
                                                        ExtraField: "ignored"
                                                    },
                                                    Id: "schema-id",
                                                    Title: "Schema",
                                                    ExtraField: "ignored"
                                                },
                                                FieldType: 3,
                                                KeywordValues: []
                                            }
                                        }
                                    }
                                ],
                                FieldType: 5,
                                KeywordValues: []
                            }
                        },
                        ComponentPresentations: [
                            {
                                RenderedContent: [{ ignored: true }, ["nested"], "plain-text"],
                                Component: {
                                    Fields: {
                                        Group: {
                                            Name: "Group",
                                            Values: ["group"],
                                            FieldType: 3,
                                            KeywordValues: [
                                                {
                                                    IsRoot: true,
                                                    IsAbstract: false,
                                                    Description: "Group Description",
                                                    Key: "group-key",
                                                    TaxonomyId: "taxonomy-id",
                                                    Path: "/Group",
                                                    RelatedKeywords: [{ Id: "related-id" }],
                                                    ParentKeywords: [],
                                                    MetadataFields: {},
                                                    Id: "group-keyword-id",
                                                    Title: "Group Keyword"
                                                }
                                            ]
                                        }
                                    },
                                    Categories: [
                                        {
                                            Keywords: [
                                                {
                                                    MetadataFields: {
                                                        schemaField: {
                                                            Name: "schemaField",
                                                            Values: [],
                                                            EmbeddedSchema: {
                                                                RootElementName: "Metadata Schema",
                                                                Id: "schema-id",
                                                                Title: "Schema"
                                                            },
                                                            FieldType: 4,
                                                            KeywordValues: []
                                                        }
                                                    },
                                                    Id: "category-keyword-id",
                                                    Title: "Category Keyword"
                                                }
                                            ],
                                            Id: "category-id",
                                            Title: "Category"
                                        }
                                    ],
                                    Id: "tcm:58-501-16",
                                    Title: "Coverage Component"
                                }
                            }
                        ]
                    }
                }, "/coverage.html");
            });

            it("should copy metadata default linked components without a schema", function() {
                const linkedWithoutSchema = recordOrEmpty(response?.data.MetadataFields?.linkedWithoutSchema);
                expectDeepSubset(linkedWithoutSchema.LinkedComponentValues, [
                    {
                        Multimedia: {
                            Url: "/linked.jpg",
                            MimeType: "image/jpeg",
                            FileName: "linked.jpg",
                            FileExtension: "jpg",
                            Size: 123,
                            Width: 640,
                            Height: 480
                        },
                        Folder: {
                            PublicationId: "folder-publication-id",
                            Id: "folder-id",
                            Title: "Folder"
                        },
                        Publication: {
                            Id: "publication-id",
                            Title: "Publication"
                        },
                        Id: "tcm:58-500-16",
                        Title: "Linked Without Schema"
                    }
                ]);
            });

            it("should preserve empty keyword values for page metadata linked component metadata", function() {
                const linkedWithoutSchema = recordOrEmpty(response?.data.MetadataFields?.linkedWithoutSchema);
                const linkedComponent = recordOrEmpty(arrayOrEmpty(linkedWithoutSchema.LinkedComponentValues)[0]);
                expectDeepSubset(linkedComponent.Fields, {
                    mediaField: {
                        Name: "mediaField",
                        Values: [],
                        FieldType: 5
                    }
                });
                expectDeepSubset(linkedComponent.MetadataFields, {
                    metadataKeyword: {
                        Name: "metadataKeyword",
                        Values: [],
                        NumericValues: [],
                        DateTimeValues: [],
                        LinkedComponentValues: [],
                        EmbeddedSchema: {
                            Folder: {
                                PublicationId: "schema-folder-publication-id",
                                Id: "schema-folder-id",
                                Title: "Schema Folder"
                            },
                            RootElementName: "LinkedMetadata",
                            Publication: {
                                Id: "schema-publication-id",
                                Title: "Schema Publication"
                            },
                            Id: "schema-id",
                            Title: "Schema"
                        },
                        FieldType: 3,
                        KeywordValues: []
                    }
                });
            });

            it("should omit non-string rendered content", function() {
                expect(componentPresentationsOrEmpty(response)[0]).to.not.have.property("RenderedContent");
            });

            it("should keep keyword details for group fields", function() {
                const group = recordOrEmpty(componentPresentationsOrEmpty(response)[0].Component?.Fields?.Group);
                expectDeepSubset(group.KeywordValues, [
                    {
                        TaxonomyId: "taxonomy-id",
                        Path: "/Group",
                        RelatedKeywords: [{ Id: "related-id" }],
                        Id: "group-keyword-id",
                        Title: "Group Keyword"
                    }
                ]);
            });

            it("should copy embedded schemas from keyword metadata defaults", function() {
                const category = recordOrEmpty(arrayOrEmpty(componentPresentationsOrEmpty(response)[0].Component?.Categories)[0]);
                const keyword = recordOrEmpty(arrayOrEmpty(category.Keywords)[0]);
                expectDeepSubset(keyword.MetadataFields, {
                    schemaField: {
                        EmbeddedSchema: {
                            RootElementName: "Metadata Schema",
                            Id: "schema-id",
                            Title: "Schema"
                        }
                    }
                });
            });
        });
        context("[Success] Linked Component Resolved Url Lookup", function() {
            let response: TridionPageGraphQlResponseLogicModel | undefined;
            before(function() {
                response = TridionRawPageUtility.flatten({
                    data: {
                        ComponentPresentations: [
                            {
                                Component: {
                                    Fields: {
                                        relatedItem: {
                                            Name: "relatedItem",
                                            Values: ["tcm:58-10-16"],
                                            FieldType: 5,
                                            KeywordValues: [
                                                {
                                                    Id: "keyword-id",
                                                    Title: "Keyword"
                                                }
                                            ],
                                            LinkedComponentValues: [
                                                {
                                                    Id: "tcm:58-10-16",
                                                    Title: "Linked Component"
                                                },
                                                {
                                                    ResolvedUrl: "/existing-url",
                                                    Id: "tcm:58-11-16",
                                                    Title: "Existing Component"
                                                },
                                                {
                                                    Multimedia: {
                                                        Url: "/image.jpg",
                                                        MimeType: "image/jpeg",
                                                        FileName: "image.jpg",
                                                        FileExtension: "jpg",
                                                        Size: 123,
                                                        Width: 640,
                                                        Height: 480
                                                    },
                                                    Id: "tcm:58-12-16",
                                                    Title: "Multimedia Component"
                                                },
                                                {
                                                    Id: "tcm:58-13-16",
                                                    Title: "GDS Place Holder Component - Global",
                                                    Schema: {
                                                        RootElementName: "GDSPlaceHolder"
                                                    }
                                                },
                                                {
                                                    Id: "tcm:58-14-16",
                                                    Title: "GDS Place Holder Component",
                                                    Schema: {
                                                        RootElementName: "GDSPlaceHolder"
                                                    }
                                                },
                                                {
                                                    Id: "tcm:58-15-16",
                                                    Title: "Linked SEO Page Metadata",
                                                    Schema: {
                                                        RootElementName: "SEOPageMetadata"
                                                    }
                                                },
                                                {
                                                    Id: "tcm:58-16-16",
                                                    Title: "CityWalk Property Asset - SEO Page Metadata",
                                                    Schema: {
                                                        RootElementName: "SEOPageMetadata"
                                                    }
                                                },
                                                {
                                                    Id: "tcm:58-17-16",
                                                    Title: "FAQ - Rides and Attractions - SEO Page Metadata",
                                                    Schema: {
                                                        RootElementName: "SEOPageMetadata"
                                                    }
                                                },
                                                {
                                                    Id: "tcm:58-18-16",
                                                    Title: "The Thirsty Fish POI Meta",
                                                    Schema: {
                                                        RootElementName: "GDSDinningMeta"
                                                    }
                                                }
                                            ]
                                        }
                                    }
                                }
                            }
                        ]
                    }
                }, "/linked.html", {
                    "tcm:58-10-16": "/resolved-url",
                    "tcm:58-13-16": "/gds/modal-test.html",
                    "tcm:58-15-16": "/seo-page.html",
                    "tcm:58-16-16": "/property-asset-page.html",
                    "tcm:58-17-16": "/faqs/rides-and-attractions/index.html"
                }, "/uor/en/us/linked.html");

            });

            it("should set resolved URLs from lookup and source values", function() {
                const relatedItem = recordOrEmpty(componentPresentationsOrEmpty(response)[0].Component?.Fields?.relatedItem);
                expectDeepSubset(relatedItem.LinkedComponentValues, [
                    {
                        ResolvedUrl: "/resolved-url",
                        Id: "tcm:58-10-16",
                        Title: "Linked Component"
                    },
                    {
                        ResolvedUrl: "/existing-url",
                        Id: "tcm:58-11-16",
                        Title: "Existing Component"
                    },
                    {
                        Multimedia: {
                            Url: "/image.jpg",
                            MimeType: "image/jpeg",
                            FileName: "image.jpg",
                            FileExtension: "jpg",
                            Size: 123,
                            Width: 640,
                            Height: 480
                        },
                        Id: "tcm:58-12-16",
                        Title: "Multimedia Component"
                    },
                    {
                        ResolvedUrl: "/uor/en/us/linked.html",
                        Id: "tcm:58-13-16",
                        Title: "GDS Place Holder Component - Global",
                        Schema: {
                            RootElementName: "GDSPlaceHolder"
                        }
                    },
                    {
                        ResolvedUrl: "/uor/en/us/linked.html",
                        Id: "tcm:58-14-16",
                        Title: "GDS Place Holder Component",
                        Schema: {
                            RootElementName: "GDSPlaceHolder"
                        }
                    },
                    {
                        ResolvedUrl: "/seo-page.html",
                        Id: "tcm:58-15-16",
                        Title: "Linked SEO Page Metadata",
                        Schema: {
                            RootElementName: "SEOPageMetadata"
                        }
                    },
                    {
                        Id: "tcm:58-16-16",
                        Title: "CityWalk Property Asset - SEO Page Metadata",
                        Schema: {
                            RootElementName: "SEOPageMetadata"
                        }
                    },
                    {
                        ResolvedUrl: "/faqs/rides-and-attractions/index.html",
                        Id: "tcm:58-17-16",
                        Title: "FAQ - Rides and Attractions - SEO Page Metadata",
                        Schema: {
                            RootElementName: "SEOPageMetadata"
                        }
                    },
                    {
                        Id: "tcm:58-18-16",
                        Title: "The Thirsty Fish POI Meta",
                        Schema: {
                            RootElementName: "GDSDinningMeta"
                        }
                    }
                ]);
            });

            it("should omit unresolved URLs for multimedia and POI metadata linked components", function() {
                const relatedItem = recordOrEmpty(componentPresentationsOrEmpty(response)[0].Component?.Fields?.relatedItem);
                expect(arrayOrEmpty(relatedItem.LinkedComponentValues)[2]).to.not.have.property("ResolvedUrl");
                expect(arrayOrEmpty(relatedItem.LinkedComponentValues)[8]).to.not.have.property("ResolvedUrl");
            });

            it("should serialize multimedia details in REST-like key order", function() {
                const relatedItem = recordOrEmpty(componentPresentationsOrEmpty(response)[0].Component?.Fields?.relatedItem);
                const multimediaComponent = recordOrEmpty(arrayOrEmpty(relatedItem.LinkedComponentValues)[2]);
                const multimedia = recordOrEmpty(multimediaComponent.Multimedia);
                expect(Object.keys(multimedia)).to.deep.equal([
                    "Url",
                    "MimeType",
                    "FileName",
                    "FileExtension",
                    "Size",
                    "Width",
                    "Height"
                ]);
            });

        });
    });
});
