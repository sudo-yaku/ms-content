import { UnknownHttpError } from "@udx-node/base-connector";
import { ErrorHandlingUtility, UdxError } from "@udx-node/error-handling";
import { ContentResortAreaCodeEnum } from "@udx-node/ms-content-connector";
import { ContentCrudMockUtility } from "@udx-node/ms-content-connector/test-utilities";
import { TridionComponentPresentationsMockUtility } from "@udx-node/tridion-connector";
import { expect } from "chai";
import sinon, { SinonStub } from "sinon";
import { ContentTridionAdapter } from "../../../adapters/tridion/content.tridion.adapter";
import { logger } from "../../../logger";
import { ContentLogicModel } from "../../../models/logic/content.logic.model";
import { ResortAreaCodeConfigLogicModel } from "../../../models/logic/resort-area-code-config.logic.model";
import { SchemaContentResultLogicModel } from "../../../models/logic/schema-content-result.logic.model";
import { LogicMockUtility } from "../../../test-utilities/mocks/logic.mock.utility";
import { TridionFieldsMockUtility } from "../../../test-utilities/mocks/tridion-fields.mock.utility";
import { TridionRawContentMockUtility } from "../../../test-utilities/mocks/tridion-raw-content.mock.utility";
import { ContentResortAreaCodeUtility } from "../../../utilities/content-resort-area-code.utility";
import { LanguageUtility } from "../../../utilities/language.utility";
import { MicrositeResolutionUtility } from "../../../utilities/microsite-resolution.utility";
import { UrlReplaceUtility } from "../../../utilities/url-replace.utility";
import { RetrievePublicationIdService } from "../retrieve-publication-id.service";
import { SearchContentBySchemaService } from "../search-content-by-schema.service";

ErrorHandlingUtility.configureUtility(logger, {});

describe("[Service] SearchContentBySchemaService", function() {
    describe("[Method] getContentBySchema", function() {
        let resolveResortAreaCodeConfigsStub: SinonStub;
        let resolveContentLanguagesStub: SinonStub;
        let retrievePublicationIdStub: SinonStub;
        let getContentBySchemaGraphQlStub: SinonStub;
        let getDynamicComponentLinksStub: SinonStub;
        let containsSchemaToReplaceStub: SinonStub;
        let updateTridionUrlsStub: SinonStub;
        let updateContentMultimediaUrlsStub: SinonStub;
        let originalUpdateContentMultimediaUrls: typeof UrlReplaceUtility.updateContentMultimediaUrls;
        let micrositePublicationIdStub: SinonStub;

        before(function() {
            originalUpdateContentMultimediaUrls = UrlReplaceUtility.updateContentMultimediaUrls.bind(UrlReplaceUtility);
            resolveResortAreaCodeConfigsStub = sinon.stub(ContentResortAreaCodeUtility, "resolveResortAreaCodeConfigs");
            resolveContentLanguagesStub = sinon.stub(LanguageUtility, "resolveContentLanguages");
            retrievePublicationIdStub = sinon.stub(RetrievePublicationIdService, "retrievePublicationId");
            getContentBySchemaGraphQlStub = sinon.stub(ContentTridionAdapter, "getContentBySchemaGraphQl");
            getDynamicComponentLinksStub = sinon.stub(ContentTridionAdapter, "getDynamicComponentLinks");
            containsSchemaToReplaceStub = sinon.stub(ContentResortAreaCodeUtility, "containsSchemaToReplace");
            updateTridionUrlsStub = sinon.stub(UrlReplaceUtility, "updateTridionUrls");
            updateContentMultimediaUrlsStub = sinon.stub(UrlReplaceUtility, "updateContentMultimediaUrls");
            micrositePublicationIdStub = sinon.stub(MicrositeResolutionUtility, "retrieveMicrositePublicationId");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Returns Flattened Schema Content", function() {
            let response: SchemaContentResultLogicModel[];

            before(async function() {
                const resortAreaCodeConfig = LogicMockUtility.resortAreaCodeConfigLogicModel({ resortAreaCode: ContentResortAreaCodeEnum.UOR });
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US", "es/MX"]);
                retrievePublicationIdStub.resolves(58);
                getContentBySchemaGraphQlStub.resolves(
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                        edges: [
                            { node: { rawContent: { data: TridionRawContentMockUtility.schemaRawContent() } } },
                            {
                                node: {
                                    rawContent: {
                                        data: TridionRawContentMockUtility.schemaRawContent("news-content-2", "tcm:58-101-16", {
                                            title: { Values: ["Second News Title"] },
                                            include_in_top_listing: { Values: ["true"] }
                                        })
                                    }
                                }
                            }
                        ]
                    })
                );
                getDynamicComponentLinksStub.resolves({
                    component100: { url: "/news/news-content" },
                    component101: { url: "/news/news-content-2" }
                });
                containsSchemaToReplaceStub.returns(false);

                response = await SearchContentBySchemaService.getContentBySchema(
                    resortAreaCodeConfig,
                    ["en/US"],
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({ lookup_values: ["UPR - News", "UPR - News Article"] })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return flattened heterogeneous content with the selected language", function() {
                expect(response[0].data).to.have.lengthOf(2);
                expect(response[0].data[0]).to.include({
                    title: "News Title",
                    priority: "1",
                    contentId: "news-content",
                    schemaRootName: "UPR - News",
                    tcmId: "tcm:58-100-16",
                    ResolvedUrl: "/news/news-content"
                });
                expect(response[0].data[0]).to.not.have.property("include_in_top_listing");
                expect(response[0].data[1].include_in_top_listing).to.equal("true");
                expect(response[0].language).to.equal("en/US");
            });

            it("should stop after the first nonempty language result", function() {
                expect(retrievePublicationIdStub.calledOnceWithExactly(
                    ContentResortAreaCodeEnum.UOR,
                    "https://test-url/uor/en/us",
                    1,
                    "web"
                )).to.equal(true);
                expect(getContentBySchemaGraphQlStub.calledOnceWithExactly(
                    ContentResortAreaCodeEnum.UOR,
                    1,
                    58,
                    ["UPR - News", "UPR - News Article"],
                    "web"
                )).to.equal(true);
            });
        });

        context("[Success] Returns Flattened Schema Content With Microsite Support", function() {
            let response: SchemaContentResultLogicModel[];
            let micrositePublicationId: number;

            before(async function() {
                const resortAreaCodeConfig = LogicMockUtility.resortAreaCodeConfigLogicModel({ resortAreaCode: ContentResortAreaCodeEnum.UOR });
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US", "es/MX"]);
                retrievePublicationIdStub.resolves(58);
                getContentBySchemaGraphQlStub.resolves(
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                        edges: [
                            { node: { rawContent: { data: TridionRawContentMockUtility.schemaRawContent() } } },
                            {
                                node: {
                                    rawContent: {
                                        data: TridionRawContentMockUtility.schemaRawContent("news-content-2", "tcm:58-101-16", {
                                            title: { Values: ["Second News Title"] },
                                            include_in_top_listing: { Values: ["true"] }
                                        })
                                    }
                                }
                            }
                        ]
                    })
                );
                getDynamicComponentLinksStub.resolves({
                    component100: { url: "/news/news-content" },
                    component101: { url: "/news/news-content-2" }
                });
                containsSchemaToReplaceStub.returns(false);
                micrositePublicationId = TridionFieldsMockUtility.publicationId();

                micrositePublicationIdStub.resolves(micrositePublicationId);

                response = await SearchContentBySchemaService.getContentBySchema(
                    resortAreaCodeConfig,
                    ["en/US"],
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({ lookup_values: ["UPR - News", "UPR - News Article"], publication_type: "youth" })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return flattened heterogeneous content with the selected language", function() {
                expect(response[0].data).to.have.lengthOf(2);
                expect(response[0].data[0]).to.include({
                    title: "News Title",
                    priority: "1",
                    contentId: "news-content",
                    schemaRootName: "UPR - News",
                    tcmId: "tcm:58-100-16",
                    ResolvedUrl: "/news/news-content"
                });
                expect(response[0].data[0]).to.not.have.property("include_in_top_listing");
                expect(response[0].data[1].include_in_top_listing).to.equal("true");
                expect(response[0].language).to.equal("en/US");
            });

            it("should stop after the first nonempty language result", function() {
                expect(retrievePublicationIdStub.calledOnceWithExactly(
                    ContentResortAreaCodeEnum.UOR,
                    "https://test-url/uor/en/us",
                    1,
                    "youth"
                )).to.equal(true);
                expect(getContentBySchemaGraphQlStub.calledOnceWithExactly(
                    ContentResortAreaCodeEnum.UOR,
                    1,
                    micrositePublicationId,
                    ["UPR - News", "UPR - News Article"],
                    "youth"
                )).to.equal(true);
            });

            it("should call for the microsite's publciation id", function() {
                expect(micrositePublicationIdStub.callCount).to.equal(1);
            });
        });

        context("[Success] Empty Edges Retry The Next Language", function() {
            let response: SchemaContentResultLogicModel[];

            before(async function() {
                const resortAreaCodeConfig = LogicMockUtility.resortAreaCodeConfigLogicModel({ resortAreaCode: ContentResortAreaCodeEnum.UOR });
                retrievePublicationIdStub.onFirstCall().resolves(58);
                retrievePublicationIdStub.onSecondCall().resolves(59);
                getContentBySchemaGraphQlStub.onFirstCall().resolves({ edges: [] });
                getContentBySchemaGraphQlStub.onSecondCall().resolves(
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                        edges: [{ node: { rawContent: { data: TridionRawContentMockUtility.schemaRawContent() } } }]
                    })
                );
                getDynamicComponentLinksStub.resolves({});
                containsSchemaToReplaceStub.returns(false);

                response = await SearchContentBySchemaService.getContentBySchema(
                    resortAreaCodeConfig,
                    ["en/US", "es/MX"],
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({ lookup_values: ["some schmea"] })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return content from the next language", function() {
                expect(response[0].data).to.have.lengthOf(1);
                expect(response[0].language).to.equal("es/MX");
                expect(getContentBySchemaGraphQlStub.callCount).to.equal(2);
                expect(retrievePublicationIdStub.secondCall.calledWithExactly(
                    ContentResortAreaCodeEnum.UOR,
                    "https://test-url/uor/es/mx",
                    1,
                    "web"
                )).to.equal(true);
            });
        });

        context("[Success] Upstream Failure Retries The Next Language", function() {
            let response: SchemaContentResultLogicModel[];

            before(async function() {
                const resortAreaCodeConfig = LogicMockUtility.resortAreaCodeConfigLogicModel({ resortAreaCode: ContentResortAreaCodeEnum.UOR });
                retrievePublicationIdStub.onFirstCall().rejects(new UnknownHttpError({ message: "test error" }));
                retrievePublicationIdStub.onSecondCall().resolves(59);
                getContentBySchemaGraphQlStub.resolves(
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                        edges: [{ node: { rawContent: { data: TridionRawContentMockUtility.schemaRawContent() } } }]
                    })
                );
                getDynamicComponentLinksStub.resolves({});
                containsSchemaToReplaceStub.returns(false);

                response = await SearchContentBySchemaService.getContentBySchema(
                    resortAreaCodeConfig,
                    ["en/US", "es/MX"],
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                        lookup_values: ["some schema"]
                    })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return content from the next language", function() {
                expect(response[0].data).to.have.lengthOf(1);
                expect(response[0].language).to.equal("es/MX");
                expect(retrievePublicationIdStub.callCount).to.equal(2);
                expect(getContentBySchemaGraphQlStub.callCount).to.equal(1);
            });
        });

        context("[Success] All Language Candidates Are Exhausted", function() {
            let response: SchemaContentResultLogicModel[];

            before(async function() {
                const resortAreaCodeConfig = LogicMockUtility.resortAreaCodeConfigLogicModel({ resortAreaCode: ContentResortAreaCodeEnum.UOR });
                retrievePublicationIdStub.resolves(58);
                getContentBySchemaGraphQlStub.resolves({ edges: [] });

                response = await SearchContentBySchemaService.getContentBySchema(
                    resortAreaCodeConfig,
                    ["en/US", "es/MX"],
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                        lookup_values: ["some schema"]
                    })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return an empty array", function() {
                expect(response[0]).to.deep.equal({ id: "schema", schema: ["some schema"], data: [], language: undefined });
                expect(getContentBySchemaGraphQlStub.callCount).to.equal(2);
            });
        });

        context("[Success] Link Resolution Failure Is Tolerated", function() {
            let response: SchemaContentResultLogicModel[];

            before(async function() {
                const resortAreaCodeConfig = LogicMockUtility.resortAreaCodeConfigLogicModel({ resortAreaCode: ContentResortAreaCodeEnum.UOR });
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                retrievePublicationIdStub.resolves(58);
                getContentBySchemaGraphQlStub.resolves(
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                        edges: [{ node: { rawContent: { data: TridionRawContentMockUtility.schemaRawContent() } } }]
                    })
                );
                getDynamicComponentLinksStub.rejects(new UnknownHttpError({ message: "test error" }));
                containsSchemaToReplaceStub.returns(false);

                response = await SearchContentBySchemaService.getContentBySchema(
                    resortAreaCodeConfig,
                    ["en/US"],
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                        lookup_values: ["some schema"]
                    })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should return content with the legacy empty ResolvedUrl value", function() {
                expect(response[0].data).to.have.lengthOf(1);
                expect(response[0].data[0].ResolvedUrl).to.equal("");
            });
        });

        context("[Success] Resolve Multimedia Is Applied In Finalization Order", function() {
            let response: SchemaContentResultLogicModel[];

            before(async function() {
                const resortConfig = LogicMockUtility.resortAreaCodeConfigLogicModel({
                    mobileMultimediaUrl: "https://media.test"
                });
                resolveResortAreaCodeConfigsStub.returns(resortConfig);
                resolveContentLanguagesStub.returns(["en/US"]);
                retrievePublicationIdStub.resolves(58);
                getContentBySchemaGraphQlStub.resolves(
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                        edges: [{
                            node: {
                                rawContent: {
                                    data: TridionRawContentMockUtility.schemaRawContent(
                                        "news-content",
                                        "tcm:58-100-16",
                                        { image: { Values: ["/images/news.jpg"] } }
                                    )
                                }
                            }
                        }]
                    })
                );
                getDynamicComponentLinksStub.resolves({});
                containsSchemaToReplaceStub.returns(true);
                updateTridionUrlsStub.callsFake((
                    _config: ResortAreaCodeConfigLogicModel,
                    content: ContentLogicModel[]
                ) => content);
                updateContentMultimediaUrlsStub.callsFake((
                    config: ResortAreaCodeConfigLogicModel,
                    content: ContentLogicModel[]
                ) => {
                    expect(content[0].language).to.equal(undefined);
                    return originalUpdateContentMultimediaUrls.call(UrlReplaceUtility, config, content);
                });

                response = await SearchContentBySchemaService.getContentBySchema(
                    resortConfig,
                    ["en/US"],
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({ resolvemultimedia: true, lookup_values: ["some schema"] })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should replace Tridion URLs before resolving multimedia and stamping language", function() {
                expect(containsSchemaToReplaceStub.calledBefore(updateTridionUrlsStub)).to.equal(true);
                expect(updateTridionUrlsStub.calledBefore(updateContentMultimediaUrlsStub)).to.equal(true);
                expect(response[0].data[0].image).to.equal("https://media.test/images/news.jpg");
                expect(response[0].language).to.equal("en/US");
            });
        });

        context("[Success] Normalizes Xhtml Rich Text Through The Full Flatten And Transform Pipeline", function() {
            let response: SchemaContentResultLogicModel[];

            before(async function() {
                const resortAreaCodeConfig = LogicMockUtility.resortAreaCodeConfigLogicModel({ resortAreaCode: ContentResortAreaCodeEnum.UOR });
                retrievePublicationIdStub.resolves(58);
                getContentBySchemaGraphQlStub.resolves(
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                        edges: [
                            {
                                node: {
                                    rawContent: {
                                        data: TridionRawContentMockUtility.megaNavRawContent(
                                            "Take a photo with Thing One<sup xmlns=\"http://www.w3.org/1999/xhtml\">" +
                                            "\u2122</sup> and Thing Two<sup xmlns=\"http://www.w3.org/1999/xhtml\">" +
                                            "\u2122</sup>, spot strange and interesting creatures on " +
                                            "Caro-Seuss-el<sup xmlns=\"http://www.w3.org/1999/xhtml\">\u2122</sup>."
                                        )
                                    }
                                }
                            }
                        ]
                    })
                );
                getDynamicComponentLinksStub.resolves({});
                containsSchemaToReplaceStub.returns(false);

                response = await SearchContentBySchemaService.getContentBySchema(
                    resortAreaCodeConfig,
                    ["en/US"],
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({ lookup_values: ["GDSMegaNavmain"] })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should have stripped the redundant xmlns declaration at the real TwitterCard.Description depth", function() {
                const description = (response[0].data[0] as Record<string, any>).megaMenuItems[0].megaSectionItem[0]
                    .subSectionMenu[0].link[0].Component[0].TwitterCard[0].Description;
                expect(description).to.equal(
                    "Take a photo with Thing One<sup>™</sup> and Thing Two<sup>™</sup>, spot strange and interesting creatures on Caro-Seuss-el<sup>™</sup>."
                );
            });
        });

        context("[Success] Normalizes Encoded Entities Through The Full Flatten And Transform Pipeline", function() {
            let response: SchemaContentResultLogicModel[];

            before(async function() {
                const resortAreaCodeConfig = LogicMockUtility.resortAreaCodeConfigLogicModel({ resortAreaCode: ContentResortAreaCodeEnum.UOR });
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US"]);
                retrievePublicationIdStub.resolves(58);
                getContentBySchemaGraphQlStub.resolves(
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                        edges: [
                            {
                                node: {
                                    rawContent: {
                                        data: TridionRawContentMockUtility.megaNavRawContent(
                                            "Find out more about Universal's newest theme park, Epic Universe. Stay " +
                                            "up-to-date about the  latest rides, attractions, hotels, &amp; " +
                                            "events at Universal Orlando."
                                        )
                                    }
                                }
                            }
                        ]
                    })
                );
                getDynamicComponentLinksStub.resolves({});
                containsSchemaToReplaceStub.returns(false);

                response = await SearchContentBySchemaService.getContentBySchema(
                    resortAreaCodeConfig,
                    ["en/US"],
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({ lookup_values: ["GDSMegaNavmain"] })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should have decoded the entity at the real TwitterCard.Description depth to match the REST literal", function() {
                const description = (response[0].data[0] as Record<string, any>).megaMenuItems[0].megaSectionItem[0]
                    .subSectionMenu[0].link[0].Component[0].TwitterCard[0].Description;
                expect(description).to.equal(
                    "Find out more about Universal's newest theme park, Epic Universe. Stay up-to-date about the " +
                    " latest rides, attractions, hotels, & events at Universal Orlando."
                );
            });
        });

        context("[Failure] All Language Candidates Throw", function() {
            let errorResponse: unknown;
            const lastLanguageError = new Error("es/MX failure");

            before(async function() {
                const resortAreaCodeConfig = LogicMockUtility.resortAreaCodeConfigLogicModel({ resortAreaCode: ContentResortAreaCodeEnum.UOR });
                retrievePublicationIdStub.onFirstCall().rejects(new UnknownHttpError({ message: "en/US failure" }));
                retrievePublicationIdStub.onSecondCall().rejects(lastLanguageError);

                try {
                    await SearchContentBySchemaService.getContentBySchema(
                        resortAreaCodeConfig,
                        ["en/US", "es/MX"],
                        ContentCrudMockUtility.getContentByTypeQueryRequestModel({ lookup_values: ["some schema"] })
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should reject with the last error normalized to a UDX error, not the raw caught error", function() {
                expect(errorResponse).to.be.instanceof(UdxError);
                expect(errorResponse).to.not.equal(lastLanguageError);
                expect(retrievePublicationIdStub.callCount).to.equal(2);
                expect(getContentBySchemaGraphQlStub.called).to.equal(false);
            });
        });

        context("[Success] Missing Edges Property Defaults To Empty Array", function() {
            let response: SchemaContentResultLogicModel[];

            before(async function() {
                const resortAreaCodeConfig = LogicMockUtility.resortAreaCodeConfigLogicModel({ resortAreaCode: ContentResortAreaCodeEnum.UOR });
                resolveResortAreaCodeConfigsStub.returns(LogicMockUtility.resortAreaCodeConfigLogicModel());
                resolveContentLanguagesStub.returns(["en/US", "es/MX"]);
                retrievePublicationIdStub.onFirstCall().resolves(58);
                retrievePublicationIdStub.onSecondCall().resolves(59);
                getContentBySchemaGraphQlStub.onFirstCall().resolves({});
                getContentBySchemaGraphQlStub.onSecondCall().resolves(
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                        edges: [{ node: { rawContent: { data: TridionRawContentMockUtility.schemaRawContent() } } }]
                    })
                );
                getDynamicComponentLinksStub.resolves({});
                containsSchemaToReplaceStub.returns(false);

                response = await SearchContentBySchemaService.getContentBySchema(
                    resortAreaCodeConfig,
                    ["en/US", "es/MX"],
                    ContentCrudMockUtility.getContentByTypeQueryRequestModel({
                        lookup_values: ["some schema"]
                    })
                );
            });

            after(function() {
                sinon.reset();
            });

            it("should treat the missing edges property as empty and retry the next language", function() {
                expect(response[0].data).to.have.lengthOf(1);
                expect(response[0].language).to.equal("es/MX");
                expect(getContentBySchemaGraphQlStub.callCount).to.equal(2);
            });
        });
    });
});
