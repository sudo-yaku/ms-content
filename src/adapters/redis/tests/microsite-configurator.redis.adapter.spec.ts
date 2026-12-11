import { UdxError } from "@udx-node/error-handling";
import { AuthenticationRedisError, NotFoundRedisError, RedisConnector } from "@udx-node/redis-connector";
import { TridionFieldsMockUtility } from "@udx-node/tridion-connector";
import { expect } from "chai";
import Sinon from "sinon";
import { TridionMicrositeConfigurationWrapperRedisModel } from "../../../models/adapters/redis/tridion-microsite-configuration-wrapper.redis.model";
import { TridionMicrositeConfigurationRedisModel } from "../../../models/adapters/redis/tridion-microsite-configuration.redis.model";
import { TridionRedisModelsMockUtility } from "../../../test-utilities/mocks/tridion-redis-models.mock.utility";
import { MicrositeConfiguratorRedisAdapter } from "../microsite-configurator.redis.adapter";

describe("[Adapter] MicrositeConfiguratorRedisAdapter", function() {
    let getStub: Sinon.SinonStub;
    let setStub: Sinon.SinonStub;

    before(function() {
        getStub = Sinon.stub(RedisConnector.prototype, "get");
        setStub = Sinon.stub(RedisConnector.prototype, "create");
    });

    after(function() {
        Sinon.restore();
    });

    describe("[Method] getMicrositeConfiguration", function() {
        context("[Success] finds an existing configuration", function() {
            let existingMicrositeConfiguration: TridionMicrositeConfigurationWrapperRedisModel;
            let response: TridionMicrositeConfigurationRedisModel[] | undefined;
            let expectedKey: string;
            before(async function() {
                existingMicrositeConfiguration = TridionRedisModelsMockUtility.tridionMicrositeConfigurationWrapperRedisModel({ data: 3 });
                const publicationId = TridionFieldsMockUtility.publicationId();
                expectedKey = `publication-id:${publicationId}`;
                getStub.resolves(existingMicrositeConfiguration);
                response = await MicrositeConfiguratorRedisAdapter.getMicrositeConfiguration(publicationId);
            });

            after(function() {
                Sinon.reset();
            });

            it("should have a configuration response of length 3", function() {
                expect(response?.length).to.equal(3);
            });

            it("should have called redis with the expected key", function() {
                expect(getStub.firstCall.args[0]).to.equal(expectedKey);
            });
        });

        context("[Success] does not find an configuration", function() {
            let response: TridionMicrositeConfigurationRedisModel[] | undefined;
            let expectedKey: string;
            before(async function() {
                const publicationId = TridionFieldsMockUtility.publicationId();
                expectedKey = `publication-id:${publicationId}`;
                getStub.rejects(new NotFoundRedisError("Publication not found", expectedKey));
                response = await MicrositeConfiguratorRedisAdapter.getMicrositeConfiguration(publicationId);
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
        });

        context("[Failure] unhandled redis error", function() {
            let response: TridionMicrositeConfigurationRedisModel[] | undefined;
            let errorResponse: unknown;
            let expectedKey: string;
            before(async function() {
                const publicationId = TridionFieldsMockUtility.publicationId();
                expectedKey = `publication-id:${publicationId}`;
                getStub.rejects(new AuthenticationRedisError());
                try {
                    response = await MicrositeConfiguratorRedisAdapter.getMicrositeConfiguration(publicationId);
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

            it("should throw an error for downstream to handle", function() {
                expect(errorResponse).to.be.instanceof(UdxError);
            });
        });
    });

    describe("[Method] setMicrositeConfiguration", function() {
        context("[Success] a configuration is saved in redis", function() {
            let redisData: TridionMicrositeConfigurationWrapperRedisModel;
            let errorResponse: unknown;
            let expectedKey: string;
            before(async function() {
                const publicationId = TridionFieldsMockUtility.publicationId();
                expectedKey = `publication-id:${publicationId}`;
                setStub.resolves();
                const data = TridionRedisModelsMockUtility.tridionMicrositeConfigurationRedisModel();
                redisData = { data: [data] };
                try {
                    await MicrositeConfiguratorRedisAdapter.setMicrositeConfiguration(publicationId, [data]);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                Sinon.reset();
            });

            it("should not have an error response", function() {
                expect(errorResponse).to.not.exist;
            });

            it("should use the expected key", function() {
                expect(setStub.firstCall.args[0]).to.equal(expectedKey);
            });

            it("should call with the expected data", function() {
                expect(setStub.firstCall.args[1]).to.deep.equal(redisData);
            });
        });

        context("[Failure] there is a problem setting the configuration", function() {
            let redisData: TridionMicrositeConfigurationWrapperRedisModel;
            let errorResponse: unknown;
            let expectedKey: string;
            before(async function() {
                const publicationId = TridionFieldsMockUtility.publicationId();
                expectedKey = `publication-id:${publicationId}`;
                setStub.rejects(new AuthenticationRedisError());
                const data = TridionRedisModelsMockUtility.tridionMicrositeConfigurationRedisModel();
                redisData = { data: [data] };
                try {
                    await MicrositeConfiguratorRedisAdapter.setMicrositeConfiguration(publicationId, [data]);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                Sinon.reset();
            });

            it("should not have an error response", function() {
                expect(errorResponse).to.be.instanceof(UdxError);
            });

            it("should use the expected key", function() {
                expect(setStub.firstCall.args[0]).to.equal(expectedKey);
            });

            it("should call with the expected data", function() {
                expect(setStub.firstCall.args[1]).to.deep.equal(redisData);
            });
        });
    });
});
