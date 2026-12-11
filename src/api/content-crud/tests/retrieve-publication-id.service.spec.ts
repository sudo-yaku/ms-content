import { ErrorHandlingUtility } from "@udx-node/error-handling";
import { ContentResortAreaCodeEnum } from "@udx-node/ms-content-connector";
import { TridionPublicationMappingResponseModel } from "@udx-node/tridion-connector";
import { expect } from "chai";
import sinon, { SinonStub } from "sinon";
import { PublicationRedisAdapter } from "../../../adapters/redis/publication.redis.adapter";
import { ContentTridionAdapter } from "../../../adapters/tridion/content.tridion.adapter";
import { PublicationNotFoundError } from "../../../errors";
import { logger } from "../../../logger";
import { TridionPublicationRedisModel } from "../../../models/adapters/redis";
import { TridionRedisModelsMockUtility } from "../../../test-utilities/mocks/tridion-redis-models.mock.utility";
import { RetrievePublicationIdService } from "../retrieve-publication-id.service";

ErrorHandlingUtility.configureUtility(logger, {});

describe("[Service] RetrievePublicationIdService", function() {
    describe("[Method] retrievePublicationId", function() {
        let getPublicationStub: SinonStub;
        let setPublicationStub: SinonStub;
        let getPublicationTridionStub: SinonStub;

        before(function() {
            getPublicationStub = sinon.stub(PublicationRedisAdapter, "getPublication");
            setPublicationStub = sinon.stub(PublicationRedisAdapter, "setPublication");
            getPublicationTridionStub = sinon.stub(ContentTridionAdapter, "getPublication");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Returns Cached PublicationId When Redis Has Valid Entry", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let siteUrl: string;
            let namespaceId: number;
            let cachedPublication: TridionPublicationRedisModel;
            let response: number;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                siteUrl = "https://example.com";
                namespaceId = 1;
                cachedPublication = TridionRedisModelsMockUtility.tridionPublicationRedisModel({
                    publicationId: 42
                });

                getPublicationStub.resolves(cachedPublication);

                try {
                    response = await RetrievePublicationIdService.retrievePublicationId(
                        resortAreaCode,
                        siteUrl,
                        namespaceId,
                        "web"
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the cached publicationId without calling Tridion or writing to Redis", function() {
                expect(response).to.equal(42);
                expect(errorResponse).to.not.exist;
                expect(getPublicationTridionStub.callCount).equals(0);
                expect(setPublicationStub.callCount).equals(0);
            });
        });

        context("[Success] Fetches From Tridion When Redis Has No Cached Entry", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let siteUrl: string;
            let namespaceId: number;
            let tridionResponse: TridionPublicationMappingResponseModel;
            let response: number;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                siteUrl = "https://example.com";
                namespaceId = 1;
                tridionResponse = { publicationId: 99 };

                getPublicationStub.resolves(undefined);
                getPublicationTridionStub.resolves(tridionResponse);
                setPublicationStub.resolves();

                try {
                    response = await RetrievePublicationIdService.retrievePublicationId(
                        resortAreaCode,
                        siteUrl,
                        namespaceId,
                        "web"
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should fetch the publicationId from Tridion, write it to Redis, and return it", function() {
                expect(response).to.equal(99);
                expect(getPublicationTridionStub.callCount).equals(1);
                expect(setPublicationStub.callCount).equals(1);
            });
        });

        context("[Success] Fetches From Tridion When Cached Entry Has Null PublicationId", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let siteUrl: string;
            let namespaceId: number;
            let response: number;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                siteUrl = "https://example.com";
                namespaceId = 1;

                getPublicationStub.resolves({ publicationId: null });
                getPublicationTridionStub.resolves({ publicationId: 77 });
                setPublicationStub.resolves();

                try {
                    response = await RetrievePublicationIdService.retrievePublicationId(
                        resortAreaCode,
                        siteUrl,
                        namespaceId,
                        "web"
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should treat a null cached publicationId as a miss and fetch from Tridion", function() {
                expect(response).to.equal(77);
                expect(getPublicationTridionStub.callCount).equals(1);
                expect(setPublicationStub.callCount).equals(1);
            });
        });

        context("[Failure] Tridion Returned Undefined PublicationId", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let siteUrl: string;
            let namespaceId: number;
            let response: number;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                siteUrl = "https://example.com";
                namespaceId = 1;

                getPublicationStub.resolves(undefined);
                getPublicationTridionStub.resolves({});

                try {
                    response = await RetrievePublicationIdService.retrievePublicationId(
                        resortAreaCode,
                        siteUrl,
                        namespaceId,
                        "web"
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should throw a PublicationNotFoundError and not write to Redis when Tridion returns no publicationId", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceOf(PublicationNotFoundError);
                expect(setPublicationStub.callCount).equals(0);
            });
        });

        context("[Failure] Tridion Returned Null PublicationId", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let siteUrl: string;
            let namespaceId: number;
            let response: number;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                siteUrl = "https://example.com";
                namespaceId = 1;

                getPublicationStub.resolves(undefined);
                getPublicationTridionStub.resolves({ publicationId: null });

                try {
                    response = await RetrievePublicationIdService.retrievePublicationId(
                        resortAreaCode,
                        siteUrl,
                        namespaceId,
                        "web"
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should throw a PublicationNotFoundError and not write to Redis when Tridion returns a null publicationId", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceOf(PublicationNotFoundError);
                expect(setPublicationStub.callCount).equals(0);
            });
        });

        context("[Failure] Tridion Adapter Threw Error", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let siteUrl: string;
            let namespaceId: number;
            let response: number;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                siteUrl = "https://example.com";
                namespaceId = 1;

                getPublicationStub.resolves(undefined);
                getPublicationTridionStub.rejects(new Error("tridion boom"));

                try {
                    response = await RetrievePublicationIdService.retrievePublicationId(
                        resortAreaCode,
                        siteUrl,
                        namespaceId,
                        "web"
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should propagate the error and not write to Redis when the Tridion adapter throws", function() {
                expect(errorResponse).to.exist;
                expect(setPublicationStub.callCount).equals(0);
            });
        });

        context("[Failure] Redis Cache Read Errored", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let siteUrl: string;
            let namespaceId: number;
            let response: number;
            let errorResponse: unknown;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                siteUrl = "https://example.com";
                namespaceId = 1;

                getPublicationStub.rejects(new Error("redis boom"));

                try {
                    response = await RetrievePublicationIdService.retrievePublicationId(
                        resortAreaCode,
                        siteUrl,
                        namespaceId,
                        "web"
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should propagate the error and not call the Tridion adapter when Redis read throws", function() {
                expect(errorResponse).to.exist;
                expect(getPublicationTridionStub.callCount).equals(0);
                expect(setPublicationStub.callCount).equals(0);
            });
        });
    });
});
