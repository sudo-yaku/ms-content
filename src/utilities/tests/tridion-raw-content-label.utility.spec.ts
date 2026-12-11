import {
    TridionComponentPresentationEdgeResponseModel,
    TridionComponentPresentationsMockUtility
} from "@udx-node/tridion-connector";
import { expect } from "chai";
import * as sinon from "sinon";
import { logger } from "../../logger";
import { TridionFlattenedFieldsLogicModel } from "../../models/logic/tridion-flattened-fields.logic.model";
import { TridionRawContentLabelUtility } from "../tridion-raw-content-label.utility";

describe("[Utility] TridionRawContentLabelUtility", function() {
    before(function() {
        sinon.stub(logger, "info");
    });

    after(function() {
        sinon.restore();
    });

    describe("[Method] isTridionRawContentEnvelopeModel", function() {
        context("[Success] Envelope Has A Component Object", function() {
            let response: boolean;

            before(function() {
                response = TridionRawContentLabelUtility.isTridionRawContentEnvelopeModel({
                    Component: { Id: "tcm:1-2-16" }
                });
            });

            it("should have returned true", function() {
                expect(response).to.equal(true);
            });
        });

        context("[Failure] Value Is Null", function() {
            let response: boolean;

            before(function() {
                response = TridionRawContentLabelUtility.isTridionRawContentEnvelopeModel(null);
            });

            it("should have returned false", function() {
                expect(response).to.equal(false);
            });
        });

        context("[Failure] Value Is An Array", function() {
            let response: boolean;

            before(function() {
                response = TridionRawContentLabelUtility.isTridionRawContentEnvelopeModel([]);
            });

            it("should have returned false", function() {
                expect(response).to.equal(false);
            });
        });

        context("[Failure] Component Is Not A Record", function() {
            let response: boolean;

            before(function() {
                response = TridionRawContentLabelUtility.isTridionRawContentEnvelopeModel({
                    Component: "not-an-object"
                });
            });

            it("should have returned false", function() {
                expect(response).to.equal(false);
            });
        });
    });

    describe("[Method] flattenEdges", function() {
        context("[Success] Flattens Multiple Edges And Picks The Newest Publish Date", function() {
            let edges: TridionComponentPresentationEdgeResponseModel[];
            let response: {
                elementSets: TridionFlattenedFieldsLogicModel[];
                latestPublishDate: string | undefined;
            };

            before(function() {
                edges = [
                    {
                        node: {
                            component: { lastPublishDate: "2024-01-01T00:00:00.701-04:00" },
                            rawContent: {
                                data: {
                                    Component: {
                                        Id: "tcm:1-2-16",
                                        Fields: {
                                            Resource: {
                                                EmbeddedValues: [
                                                    {
                                                        Key: { Values: ["title"] },
                                                        Value: { Values: [
                                                            "Shared &quot;Title&quot; &lt;p&gt;Text&lt;/p&gt;"
                                                        ] }
                                                    },
                                                    {
                                                        Key: { Values: ["duplicate"] },
                                                        Value: { Values: ["Older Value"] }
                                                    }
                                                ]
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    },
                    {
                        node: {
                            component: { lastPublishDate: "2024-06-01T00:00:00.036-04:00" },
                            rawContent: {
                                data: {
                                    Component: {
                                        Id: "tcm:1-2-17",
                                        Fields: {
                                            Resource: {
                                                EmbeddedValues: [
                                                    {
                                                        Key: { Values: ["subtitle"] },
                                                        Value: { Values: ["App Subtitle"] }
                                                    },
                                                    {
                                                        Key: { Values: ["duplicate"] },
                                                        Value: { Values: ["Newest Value"] }
                                                    }
                                                ]
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                ].map((edge) => TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel(edge));

                response = TridionRawContentLabelUtility.flattenEdges(edges);
            });

            it("should have returned both element sets and the newest publish date", function() {
                expect(response).to.deep.equal({
                    elementSets: [
                        { subtitle: "App Subtitle", duplicate: "Newest Value" },
                        { title: "Shared &quot;Title&quot; &lt;p&gt;Text&lt;/p&gt;" }
                    ],
                    latestPublishDate: "2024-06-01T00:00:00-04:00"
                });
            });
        });

        context("[Success] Picks The Newest Publish Date When Edges Are Out Of Order", function() {
            let response: {
                elementSets: TridionFlattenedFieldsLogicModel[];
                latestPublishDate: string | undefined;
            };

            before(function() {
                response = TridionRawContentLabelUtility.flattenEdges([
                    {
                        node: {
                            component: { lastPublishDate: "2024-03-01T00:00:00.701-04:00" },
                            rawContent: {
                                data: {
                                    Component: {
                                        Id: "tcm:1-2-20",
                                        Fields: {
                                            Resource: {
                                                EmbeddedValues: [
                                                    {
                                                        Key: { Values: ["middle"] },
                                                        Value: { Values: ["Middle"] }
                                                    }
                                                ]
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    },
                    {
                        node: {
                            component: { lastPublishDate: "2024-09-15T08:30:45.123-04:00" },
                            rawContent: {
                                data: {
                                    Component: {
                                        Id: "tcm:1-2-21",
                                        Fields: {
                                            Resource: {
                                                EmbeddedValues: [
                                                    {
                                                        Key: { Values: ["newest"] },
                                                        Value: { Values: ["Newest"] }
                                                    }
                                                ]
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    },
                    {
                        node: {
                            component: { lastPublishDate: "2024-01-01T00:00:00.701-04:00" },
                            rawContent: {
                                data: {
                                    Component: {
                                        Id: "tcm:1-2-22",
                                        Fields: {
                                            Resource: {
                                                EmbeddedValues: [
                                                    {
                                                        Key: { Values: ["oldest"] },
                                                        Value: { Values: ["Oldest"] }
                                                    }
                                                ]
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                ].map((edge) => TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel(edge)));
            });

            it("should have returned the newest publish date without milliseconds", function() {
                expect(response.latestPublishDate).to.equal("2024-09-15T08:30:45-04:00");
            });

            it("should have ordered the element sets newest first", function() {
                expect(response.elementSets).to.deep.equal([
                    { newest: "Newest" },
                    { middle: "Middle" },
                    { oldest: "Oldest" }
                ]);
            });
        });

        context("[Failure] Edges Is Undefined", function() {
            let response: {
                elementSets: TridionFlattenedFieldsLogicModel[];
                latestPublishDate: string | undefined;
            };

            before(function() {
                response = TridionRawContentLabelUtility.flattenEdges(undefined);
            });

            it("should have returned an empty result", function() {
                expect(response).to.deep.equal({
                    elementSets: [],
                    latestPublishDate: undefined
                });
            });
        });

        context("[Success] Skips Edges With Invalid Envelope And Ignores Invalid Publish Date", function() {
            let response: {
                elementSets: TridionFlattenedFieldsLogicModel[];
                latestPublishDate: string | undefined;
            };

            before(function() {
                response = TridionRawContentLabelUtility.flattenEdges([
                    { node: { rawContent: { data: {} } } },
                    {},
                    {
                        node: {
                            component: { lastPublishDate: "not-a-date" },
                            rawContent: {
                                data: {
                                    Component: {
                                        Id: "tcm:1-2-99",
                                        Fields: {
                                            Resource: {
                                                EmbeddedValues: [
                                                    {
                                                        Key: { Values: ["only"] },
                                                        Value: { Values: ["Kept"] }
                                                    }
                                                ]
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                ].map((edge) => TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel(edge)));
            });

            it("should have kept only the valid element set and left publish date undefined", function() {
                expect(response).to.deep.equal({
                    elementSets: [{ only: "Kept" }],
                    latestPublishDate: undefined
                });
            });
        });
    });

    describe("[Method] flatten", function() {
        context("[Success] Resource Wins Over ResourceRTF And ResourceMultimedia For Same Key", function() {
            let response: TridionFlattenedFieldsLogicModel | undefined;

            before(function() {
                response = TridionRawContentLabelUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Fields: {
                            ResourceMultimedia: {
                                EmbeddedValues: [
                                    {
                                        Key: { Values: ["sharedKey"] },
                                        Value: {
                                            LinkedComponentValues: [
                                                { Multimedia: { Url: "https://cdn/img.jpg" } }
                                            ]
                                        }
                                    },
                                    {
                                        Key: { Values: ["mediaOnly"] },
                                        Value: {
                                            LinkedComponentValues: [
                                                { Multimedia: { Url: "https://cdn/only.jpg" } }
                                            ]
                                        }
                                    }
                                ]
                            },
                            ResourceRTF: {
                                EmbeddedValues: [
                                    {
                                        Key: { Values: ["sharedKey"] },
                                        Value: { Values: ["<p>From RTF</p>"] }
                                    },
                                    {
                                        Key: { Values: ["rtfOnly"] },
                                        Value: { Values: ["<p>Only RTF</p>"] }
                                    }
                                ]
                            },
                            Resource: {
                                EmbeddedValues: [
                                    {
                                        Key: { Values: ["sharedKey"] },
                                        Value: { Values: ["From Resource"] }
                                    },
                                    {
                                        Key: { Values: ["plainOnly"] },
                                        Value: { Values: ["Only Resource"] }
                                    }
                                ]
                            }
                        }
                    }
                });
            });

            it("should have returned Resource over RTF and Multimedia for the shared key and merged uniques", function() {
                expect(response).to.deep.equal({
                    sharedKey: "From Resource",
                    mediaOnly: "https://cdn/only.jpg",
                    rtfOnly: "<p>Only RTF</p>",
                    plainOnly: "Only Resource"
                });
            });
        });

        context("[Success] Keeps First Occurrence When A Key Repeats Within The Same Field", function() {
            let response: TridionFlattenedFieldsLogicModel | undefined;

            before(function() {
                response = TridionRawContentLabelUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Fields: {
                            Resource: {
                                EmbeddedValues: [
                                    {
                                        Key: { Values: ["dup"] },
                                        Value: { Values: ["first"] }
                                    },
                                    {
                                        Key: { Values: ["dup"] },
                                        Value: { Values: ["second"] }
                                    }
                                ]
                            }
                        }
                    }
                });
            });

            it("should have kept the first value for the duplicated key", function() {
                expect(response).to.deep.equal({ dup: "first" });
            });
        });

        context("[Success] Normalizes Xhtml Rich Text Markers In A Resource Value", function() {
            let response: TridionFlattenedFieldsLogicModel | undefined;

            before(function() {
                response = TridionRawContentLabelUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Fields: {
                            ResourceRTF: {
                                EmbeddedValues: [
                                    {
                                        Key: { Values: ["richTextKey"] },
                                        Value: {
                                            Values: [
                                                "<span xmlns=\"http://www.w3.org/1999/xhtml\">Fast &amp; Furious</span>"
                                            ]
                                        }
                                    }
                                ]
                            }
                        }
                    }
                });
            });

            it("should have stripped the xmlns declaration and decoded the entity", function() {
                expect(response).to.deep.equal({ richTextKey: "<span>Fast & Furious</span>" });
            });
        });

        context("[Success] Returns Empty Object When Component Has No Fields", function() {
            let response: TridionFlattenedFieldsLogicModel | undefined;

            before(function() {
                response = TridionRawContentLabelUtility.flatten({
                    Component: { Id: "tcm:1-2-16" }
                });
            });

            it("should have returned an empty object", function() {
                expect(response).to.deep.equal({});
            });
        });

        context("[Success] Skips Multimedia Entries With Missing Or Non-String Url", function() {
            let response: TridionFlattenedFieldsLogicModel | undefined;

            before(function() {
                response = TridionRawContentLabelUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Fields: {
                            ResourceMultimedia: {
                                EmbeddedValues: [
                                    "pair-not-a-record",
                                    {
                                        Key: "key-not-a-record",
                                        Value: { LinkedComponentValues: [{ Multimedia: { Url: "https://cdn/x.jpg" } }] }
                                    },
                                    {
                                        Key: { Values: ["badValue"] },
                                        Value: "not-a-record"
                                    },
                                    {
                                        Key: { Values: ["badLinked"] },
                                        Value: { LinkedComponentValues: "nope" }
                                    },
                                    {
                                        Key: { Values: ["emptyLinked"] },
                                        Value: { LinkedComponentValues: [] }
                                    },
                                    {
                                        Key: { Values: ["linkedNotRecord"] },
                                        Value: { LinkedComponentValues: ["string-linked"] }
                                    },
                                    {
                                        Key: { Values: ["multimediaNotRecord"] },
                                        Value: { LinkedComponentValues: [{ Multimedia: "nope" }] }
                                    },
                                    {
                                        Key: { Values: ["urlNotString"] },
                                        Value: { LinkedComponentValues: [{ Multimedia: { Url: 42 } }] }
                                    },
                                    {
                                        Key: { Values: ["urlEmpty"] },
                                        Value: { LinkedComponentValues: [{ Multimedia: { Url: "" } }] }
                                    },
                                    {
                                        Key: { Values: ["ok"] },
                                        Value: { LinkedComponentValues: [{ Multimedia: { Url: "https://cdn/ok.jpg" } }] }
                                    }
                                ]
                            }
                        }
                    }
                });
            });

            it("should have kept only the valid multimedia entry", function() {
                expect(response).to.deep.equal({ ok: "https://cdn/ok.jpg" });
            });
        });

        context("[Success] Skips Embedded Entries With Invalid Pair, Key, Or Value", function() {
            let response: TridionFlattenedFieldsLogicModel | undefined;

            before(function() {
                response = TridionRawContentLabelUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Fields: {
                            Resource: {
                                EmbeddedValues: [
                                    "not-a-pair",
                                    {
                                        Key: { Values: [42] },
                                        Value: { Values: ["x"] }
                                    },
                                    {
                                        Key: { Values: [""] },
                                        Value: { Values: ["x"] }
                                    },
                                    {
                                        Key: { Values: ["k"] },
                                        Value: { Values: [123] }
                                    },
                                    {
                                        Key: { Values: "nope" },
                                        Value: { Values: ["x"] }
                                    },
                                    {
                                        Key: { Values: ["good"] },
                                        Value: { Values: ["yes"] }
                                    }
                                ]
                            }
                        }
                    }
                });
            });

            it("should have kept only the valid embedded entry", function() {
                expect(response).to.deep.equal({ good: "yes" });
            });
        });

        context("[Success] Returns Empty When EmbeddedValues Is Not An Array", function() {
            let response: TridionFlattenedFieldsLogicModel | undefined;

            before(function() {
                response = TridionRawContentLabelUtility.flatten({
                    Component: {
                        Id: "tcm:1-2-16",
                        Fields: {
                            Resource: { EmbeddedValues: "not-an-array" },
                            ResourceRTF: {},
                            ResourceMultimedia: { EmbeddedValues: null }
                        }
                    }
                });
            });

            it("should have returned an empty flattened result", function() {
                expect(response).to.deep.equal({});
            });
        });

        context("[Failure] Envelope Has No Component", function() {
            let response: TridionFlattenedFieldsLogicModel | undefined;

            before(function() {
                response = TridionRawContentLabelUtility.flatten({});
            });

            it("should have returned undefined", function() {
                expect(response).to.equal(undefined);
            });
        });

        context("[Failure] Envelope Is Not A Record", function() {
            let response: TridionFlattenedFieldsLogicModel | undefined;

            before(function() {
                response = TridionRawContentLabelUtility.flatten(null);
            });

            it("should have returned undefined", function() {
                expect(response).to.equal(undefined);
            });
        });
    });
});
