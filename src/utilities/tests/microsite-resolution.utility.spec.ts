import { TridionComponentPresentationsMockUtility } from "@udx-node/tridion-connector";
import { expect } from "chai";
import Sinon from "sinon";
import { MicrositeConfiguratorRedisAdapter } from "../../adapters/redis/microsite-configurator.redis.adapter";
import { ContentTridionAdapter } from "../../adapters/tridion/content.tridion.adapter";
import { RetrievePublicationIdService } from "../../api/content-crud/retrieve-publication-id.service";
import { ContentNotFoundError } from "../../errors";
import { LogicMockUtility } from "../../test-utilities/mocks/logic.mock.utility";
import { TridionFieldsMockUtility } from "../../test-utilities/mocks/tridion-fields.mock.utility";
import { TridionRedisModelsMockUtility } from "../../test-utilities/mocks/tridion-redis-models.mock.utility";
import { MicrositeResolutionUtility } from "../microsite-resolution.utility";
import { TridionRawContentUtility } from "../tridion-raw-content.utility";

describe("[Utility] MicrositeResolutionUtility", function() {
    let redisGetStub: Sinon.SinonStub;
    let redisSetStub: Sinon.SinonStub;
    let getContentStub: Sinon.SinonStub;
    let flattenStub: Sinon.SinonStub;
    let getPublicationStub: Sinon.SinonStub;

    before(function() {
        redisGetStub = Sinon.stub(MicrositeConfiguratorRedisAdapter, "getMicrositeConfiguration");
        redisSetStub = Sinon.stub(MicrositeConfiguratorRedisAdapter, "setMicrositeConfiguration");
        getContentStub = Sinon.stub(ContentTridionAdapter, "getContentByIdsGraphQl");
        flattenStub = Sinon.stub(TridionRawContentUtility, "flatten");
        getPublicationStub = Sinon.stub(RetrievePublicationIdService, "retrievePublicationId");
    });

    after(function() {
        Sinon.restore();
    });

    describe("[Method] retrieveMicrositePublicationId", function() {
        context("[Success] retrieves the microsite from redis", function() {
            let response: number;
            let publicationId: number;
            before(async function() {
                redisGetStub.resolves([TridionRedisModelsMockUtility.tridionMicrositeConfigurationRedisModel({ site: "test" })]);
                publicationId = TridionFieldsMockUtility.publicationId();
                getPublicationStub.resolves(publicationId);
                response = await MicrositeResolutionUtility.retrieveMicrositePublicationId(
                    LogicMockUtility.resortAreaCodeConfigLogicModel(),
                    "test",
                    58,
                    "en/US",
                    "content-graph-ql"
                );
            });

            after(function() {
                Sinon.reset();
            });

            it("should return the same response as the publicationId", function() {
                expect(response).to.equal(publicationId);
            });

            it("should call to redis with resort area code's publication id", function() {
                expect(redisGetStub.firstCall.args[0]).to.equal(58);
            });

            it("should call the publication retrieval with the microsite name", function() {
                expect(getPublicationStub.firstCall.args[1]).to.include("test");
            });
        });

        context("[Success] retrieves the microsite from Tridion", function() {
            let response: number;
            let publicationId: number;
            let micrositeName: string;
            before(async function() {
                micrositeName = TridionFieldsMockUtility.micrositeName();
                redisGetStub.resolves(undefined);
                getContentStub.resolves(TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                    edges: [
                        {
                            node: {
                                rawContent: {
                                    data: {}
                                }
                            }
                        }
                    ]
                }
                ));
                flattenStub.returns(LogicMockUtility.contentGraphQlLogicModel({
                    data: {
                        sites: [
                            {
                                site: micrositeName,
                                domain: TridionFieldsMockUtility.micrositeDomain()
                            },
                            {
                                site: TridionFieldsMockUtility.micrositeName()
                            }
                        ]
                    }
                }));
                publicationId = TridionFieldsMockUtility.publicationId();
                getPublicationStub.resolves(publicationId);
                response = await MicrositeResolutionUtility.retrieveMicrositePublicationId(
                    LogicMockUtility.resortAreaCodeConfigLogicModel(),
                    micrositeName,
                    58,
                    "en/US",
                    "content-graph-ql"
                );
            });

            after(function() {
                Sinon.reset();
            });

            it("should call to redis with resort area code's publication id", function() {
                expect(redisGetStub.firstCall.args[0]).to.equal(58);
            });

            it("should call the get content service", function() {
                expect(getContentStub.callCount).to.equal(1);
            });

            it("should call the publication retrieval with the microsite name", function() {
                expect(getPublicationStub.firstCall.args[1]).to.include(micrositeName.toLowerCase());
            });

            it("should return the same response as the publicationId", function() {
                expect(response).to.equal(publicationId);
            });

            it("should call the redis set stub", function() {
                expect(redisSetStub.callCount).to.equal(1);
            });
        });

        context("[Failure] no microsite matches in the configuration", function() {
            let response: number;
            let publicationId: number;
            let errorResponse: unknown;
            before(async function() {
                redisGetStub.resolves([TridionRedisModelsMockUtility.tridionMicrositeConfigurationRedisModel({ site: "test" })]);
                publicationId = TridionFieldsMockUtility.publicationId();
                getPublicationStub.resolves(publicationId);
                try {
                    response = await MicrositeResolutionUtility.retrieveMicrositePublicationId(
                        LogicMockUtility.resortAreaCodeConfigLogicModel(),
                        "tester",
                        58,
                        "en/US",
                        "content-graph-ql"
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                Sinon.reset();
            });

            it("should return the same response as the publicationId", function() {
                expect(response).to.not.exist;
            });

            it("should call to redis with resort area code's publication id", function() {
                expect(redisGetStub.firstCall.args[0]).to.equal(58);
            });

            it("should throw an error for an invalid microsite", function() {
                expect(errorResponse).to.be.instanceOf(ContentNotFoundError);
            });

        });

        context("[Failure] no microsites returned from tridion", function() {
            let response: number;
            let micrositeName: string;
            let errorResponse: unknown;
            before(async function() {
                micrositeName = TridionFieldsMockUtility.micrositeName();
                redisGetStub.resolves(undefined);
                getContentStub.resolves(TridionComponentPresentationsMockUtility.tridionComponentPresentationConnectionResponseModel({
                    edges: []
                }));
                try {
                    response = await MicrositeResolutionUtility.retrieveMicrositePublicationId(
                        LogicMockUtility.resortAreaCodeConfigLogicModel(),
                        micrositeName,
                        58,
                        "en/US",
                        "content-graph-ql"
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                Sinon.reset();
            });

            it("should call to redis with resort area code's publication id", function() {
                expect(redisGetStub.firstCall.args[0]).to.equal(58);
            });

            it("should call the get content service", function() {
                expect(getContentStub.callCount).to.equal(1);
            });

            it("should not call the publication retrieval", function() {
                expect(getPublicationStub.callCount).to.equal(0);
            });

            it("should not call the redis set stub", function() {
                expect(redisSetStub.callCount).to.equal(0);
            });

            it("should throw an error", function() {
                expect(errorResponse).to.be.instanceOf(ContentNotFoundError);
            });

            it("should not have a response", function() {
                expect(response).to.not.exist;
            });
        });
    });
});
