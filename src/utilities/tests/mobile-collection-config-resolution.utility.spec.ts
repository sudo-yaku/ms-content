import { ContentResortAreaCodeEnum } from "@udx-node/ms-content-connector";
import { expect } from "chai";
import * as Sinon from "sinon";
import { MobileCollectionConfigRedisAdapter } from "../../adapters/redis/mobile-collection-config.redis.adapter";
import { ContentTridionAdapter } from "../../adapters/tridion/content.tridion.adapter";
import { PublicationTypeEnum } from "../../enums/publication-type.enum";
import { ContentNotFoundError } from "../../errors";
import { TridionMobileCollectionConfigRedisModel } from "../../models/adapters/redis";
import { TridionRedisModelsMockUtility } from "../../test-utilities/mocks/tridion-redis-models.mock.utility";
import { MobileCollectionConfigResolutionUtility } from "../mobile-collection-config-resolution.utility";
import { SiteUrlUtility } from "../site-url.utility";

describe("[Utility] MobileCollectionConfigResolutionUtility", function() {
    describe("[Method] getMobileCollectionConfigs", function() {
        let getContentConfigsStub: Sinon.SinonStub;
        let getContentByIdsGraphQlStub: Sinon.SinonStub;
        let setContentConfigsStub: Sinon.SinonStub;

        const publicationId = 58;
        const siteUrl = "https://fakeurl/uor/en/us";
        const sourcePath = "/uor/en/us/index.html";
        let publicationType: PublicationTypeEnum;

        before(function() {
            publicationType = PublicationTypeEnum.web;
            getContentConfigsStub = Sinon.stub(MobileCollectionConfigRedisAdapter, "getMobileCollectionConfigs");
            getContentByIdsGraphQlStub = Sinon.stub(ContentTridionAdapter, "getContentByIdsGraphQl");
            setContentConfigsStub = Sinon.stub(MobileCollectionConfigRedisAdapter, "setMobileCollectionConfigs");
        });

        after(function() {
            Sinon.restore();
        });

        context("[Success] Content configs exists in redis", function() {
            let cachedConfiguration: TridionMobileCollectionConfigRedisModel;
            let response: TridionMobileCollectionConfigRedisModel;

            before(async function() {
                cachedConfiguration = TridionRedisModelsMockUtility.tridionMobileCollectionConfigRedisModel();
                getContentConfigsStub.resolves(cachedConfiguration);

                response = await MobileCollectionConfigResolutionUtility.getMobileCollectionConfigs(
                    ContentResortAreaCodeEnum.UOR,
                    siteUrl,
                    publicationId,
                    sourcePath,
                    publicationType
                );
            });

            after(function() {
                Sinon.reset();
            });

            it("should return the cached content configuration", function() {
                expect(response).to.deep.equal(cachedConfiguration);
            });

            it("should not call tridion", function() {
                Sinon.assert.notCalled(getContentByIdsGraphQlStub);
            });
        });

        context("[Success] Content configuration is loaded from tridion", function() {
            let response: TridionMobileCollectionConfigRedisModel;

            before(async function() {
                getContentConfigsStub.resolves(undefined);
                getContentByIdsGraphQlStub.resolves({
                    edges: [
                        {
                            node: {
                                rawContent: {
                                    data: {
                                        Component: {
                                            LastPublishedDate: "0001-01-01T00:00:00",
                                            RevisionDate: "2026-11-02T21:13:58.068Z",
                                            Schema: {
                                                Folder: {
                                                    PublicationId: "tcm:0-58-1",
                                                    Id: "tcm:58-103-2",
                                                    Title: "Editorial Schemas"
                                                },
                                                RootElementName: "msContentServiceConfigurations",
                                                Publication: {
                                                    Id: "tcm:0-58-1",
                                                    Title: "060 UO.com Website (EN-US)"
                                                },
                                                Id: "tcm:58-306331-8",
                                                Title: "MS Content Service Configurations"
                                            },
                                            Fields: {
                                                configs: {
                                                    Name: "configs",
                                                    EmbeddedValues: [
                                                        {
                                                            Key: {
                                                                Name: "Key",
                                                                Values: ["mobileChildComponentTemplateId"],
                                                                FieldType: 0
                                                            },
                                                            Value: {
                                                                Name: "Value",
                                                                Values: ["194"]

                                                            }
                                                        },
                                                        {
                                                            Key: {
                                                                Name: "Key",
                                                                Values: ["mobileCollectionTemplateId"]
                                                            },
                                                            Value: {
                                                                Name: "Value",
                                                                Values: ["260"]
                                                            }
                                                        },
                                                        {
                                                            Key: {
                                                                Name: "Key",
                                                                Values: ["mobileAllSetAndLayoutCollectionsTemplateId"]
                                                            },
                                                            Value: {
                                                                Name: "Value",
                                                                Values: ["260222"]
                                                            }
                                                        }
                                                    ],
                                                    EmbeddedSchema: {
                                                        Folder: {
                                                            PublicationId: "tcm:0-58-1",
                                                            Id: "tcm:58-56-2",
                                                            Title: "Embedded Schemas"
                                                        },
                                                        RootElementName: "KeyValue",
                                                        Publication: {
                                                            Id: "tcm:0-58-1",
                                                            Title: "060 UO.com Website (EN-US)"
                                                        },
                                                        Id: "tcm:58-542-8",
                                                        Title: "Key Value - Embedded"
                                                    },
                                                    FieldType: 4
                                                }
                                            },
                                            MetadataFields: {
                                                contentId: {
                                                    Name: "contentId",
                                                    Values: ["ms-content-configs"],
                                                    NumericValues: [],
                                                    DateTimeValues: [],
                                                    LinkedComponentValues: [],
                                                    FieldType: 0,
                                                    XPath: "tcm:Metadata/custom:Metadata/custom:contentId",
                                                    KeywordValues: []
                                                }
                                            },
                                            ComponentType: 1,
                                            Folder: {
                                                PublicationId: "tcm:0-58-1",
                                                Id: "tcm:58-1867-2",
                                                Title: "Configuration Components"
                                            },
                                            Categories: [],
                                            Version: 10,
                                            Publication: {
                                                Id: "tcm:0-58-1",
                                                Title: "060 UO.com Website (EN-US)"
                                            },
                                            OwningPublication: {
                                                Id: "tcm:0-17-1",
                                                Title: "010 UPR Schemas"
                                            },
                                            Id: "tcm:58-306332",
                                            Title: "UOR - MS Content Configurations"
                                        }
                                    }
                                }
                            }
                        }
                    ]
                });
                setContentConfigsStub.resolves();

                response = await MobileCollectionConfigResolutionUtility.getMobileCollectionConfigs(
                    ContentResortAreaCodeEnum.UOR,
                    siteUrl,
                    publicationId,
                    sourcePath,
                    publicationType
                );
            });

            after(function() {
                Sinon.reset();
            });

            it("should return the transformed content configuration", function() {
                expect(response.mobileChildComponentTemplateId).to.equal(194);
                expect(response.mobileCollectionTemplateId).to.equal(260);
                expect(response.mobileAllSetAndLayoutCollectionsTemplateId).to.equal(260222);
            });

            it("should call the get content service", function() {
                expect(getContentByIdsGraphQlStub.callCount).to.equal(1);
            });

            it("should call tridion with the content config id", function() {
                expect(getContentByIdsGraphQlStub.callCount).to.equal(1);
                expect(getContentByIdsGraphQlStub.firstCall.args).to.deep.equal([
                    ContentResortAreaCodeEnum.UOR,
                    ["ms-content-configs"],
                    siteUrl,
                    SiteUrlUtility.NAMESPACE_ID,
                    publicationId,
                    publicationType
                ]);
            });

            it("should cache the transformed content configuration", function() {
                expect(setContentConfigsStub.callCount).to.equal(1);
                expect(setContentConfigsStub.firstCall.args).to.deep.equal([publicationId, response]);
            });
        });

        context("[Failure] Content configuration is missing from tridion", function() {
            let errorResponse: unknown;

            before(async function() {
                getContentConfigsStub.resolves(undefined);
                getContentByIdsGraphQlStub.resolves({ edges: [] });

                try {
                    await MobileCollectionConfigResolutionUtility.getMobileCollectionConfigs(
                        ContentResortAreaCodeEnum.UOR,
                        siteUrl,
                        publicationId,
                        sourcePath,
                        publicationType
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                Sinon.reset();
            });

            it("should throw a content not found error", function() {
                expect(errorResponse).to.be.instanceOf(ContentNotFoundError);
            });

            it("should call to redis with resort area code's publication id", function() {
                expect(getContentConfigsStub.callCount).to.equal(1);
                expect(getContentConfigsStub.firstCall.args).to.deep.equal([publicationId]);
            });

            it("should call the get content tridion adapter", function() {
                expect(getContentByIdsGraphQlStub.callCount).to.equal(1);
            });

            it("should not call the redis set stub", function() {
                expect(setContentConfigsStub.callCount).to.equal(0);
            });

        });
    });
});
