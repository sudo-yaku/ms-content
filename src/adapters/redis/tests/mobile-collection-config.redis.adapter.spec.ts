import { UdxError } from "@udx-node/error-handling";
import { AuthenticationRedisError, ClientClosedRedisError, NotFoundRedisError, RedisConnector } from "@udx-node/redis-connector";
import { expect } from "chai";
import * as Sinon from "sinon";
import { TridionMobileCollectionConfigRedisModel } from "../../../models/adapters/redis";
import { TridionFieldsMockUtility } from "../../../test-utilities/mocks/tridion-fields.mock.utility";
import { TridionRedisModelsMockUtility } from "../../../test-utilities/mocks/tridion-redis-models.mock.utility";
import { MobileCollectionConfigRedisAdapter } from "../mobile-collection-config.redis.adapter";

describe("[Adapter] MobileCollectionConfigRedisAdapter", function() {
    let getStub: Sinon.SinonStub;
    let setStub: Sinon.SinonStub;

    before(function() {
        getStub = Sinon.stub(RedisConnector.prototype, "get");
        setStub = Sinon.stub(RedisConnector.prototype, "create");
    });

    after(function() {
        Sinon.restore();
    });

    describe("[Method] getMobileCollectionConfigurations", function() {
        context("[Success] Content configuration is cached", function() {
            let existingConfiguration: TridionMobileCollectionConfigRedisModel;
            let publicationId: number;
            let response: TridionMobileCollectionConfigRedisModel | undefined;
            let expectedKey: string;

            before(async function() {
                existingConfiguration = TridionRedisModelsMockUtility.tridionMobileCollectionConfigRedisModel();
                publicationId = TridionFieldsMockUtility.publicationId();
                expectedKey = `publication-id:${publicationId}`;
                getStub.resolves(existingConfiguration);
                response = await MobileCollectionConfigRedisAdapter.getMobileCollectionConfigs(publicationId);
            });

            after(function() {
                Sinon.reset();
            });

            it("should return the cached configuration", function() {
                expect(response).to.deep.equal(existingConfiguration);
            });

            it("should have called redis with the expected key", function() {
                expect(getStub.firstCall.args[0]).to.equal(expectedKey);
            });
        });

        context("[Success] Content configuration is not cached", function() {
            let response: TridionMobileCollectionConfigRedisModel | undefined;
            let errorResponse: unknown;

            before(async function() {
                getStub.rejects(new NotFoundRedisError("No content configuration found", "publication-id:1"));

                try {
                    response = await MobileCollectionConfigRedisAdapter.getMobileCollectionConfigs(1);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                Sinon.reset();
            });

            it("should return undefined", function() {
                expect(response).to.equal(undefined);
            });

            it("should not throw an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] [Failure] unhandled redis error", function() {
            let response: TridionMobileCollectionConfigRedisModel | undefined;
            let errorResponse: unknown;
            let expectedKey: string;

            before(async function() {
                const publicationId = TridionFieldsMockUtility.publicationId();
                getStub.rejects(new AuthenticationRedisError());
                expectedKey = `publication-id:${publicationId}`;

                try {
                    response = await MobileCollectionConfigRedisAdapter.getMobileCollectionConfigs(publicationId);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                Sinon.reset();
            });

            it("should have a response of undefined", function() {
                expect(response).to.not.exist;
            });

            it("should have called redis with the expected key", function() {
                expect(getStub.firstCall.args[0]).to.equal(expectedKey);
            });

            it("should throw a UdxError", function() {
                expect(errorResponse).to.be.instanceof(UdxError);
            });
        });
    });

    describe("[Method] setMobileCollectionConfigurations", function() {
        context("[Success] Content Configuration Is Cached", function() {
            let configurationToCache: TridionMobileCollectionConfigRedisModel;
            let publicationId: number;
            let response: unknown;
            let errorResponse: unknown;
            let expectedKey: string;

            before(async function() {
                publicationId = TridionFieldsMockUtility.publicationId();
                expectedKey = `publication-id:${publicationId}`;
                configurationToCache = TridionRedisModelsMockUtility.tridionMobileCollectionConfigRedisModel();
                setStub.resolves();

                try {
                    response = await MobileCollectionConfigRedisAdapter.setMobileCollectionConfigs(publicationId, configurationToCache);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                Sinon.reset();
            });

            it("should return successfully", function() {
                expect(response).to.not.exist;
            });

            it("should use the expected key", function() {
                expect(setStub.firstCall.args[0]).to.equal(expectedKey);
            });

            it("should call with the expected data", function() {
                expect(setStub.firstCall.args[1]).to.deep.equal(configurationToCache);
            });

            it("should not throw an error", function() {
                expect(errorResponse).to.not.exist;
            });

        });

        context("[Failure] Redis Set Fails", function() {
            let configurationToCache: TridionMobileCollectionConfigRedisModel;
            let errorResponse: unknown;

            before(async function() {
                configurationToCache = TridionRedisModelsMockUtility.tridionMobileCollectionConfigRedisModel();
                setStub.rejects(new ClientClosedRedisError());

                try {
                    await MobileCollectionConfigRedisAdapter.setMobileCollectionConfigs(1, configurationToCache);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                Sinon.reset();
            });

            it("should throw a UdxError", function() {
                expect(errorResponse).to.be.instanceof(UdxError);
            });
        });
    });
});
