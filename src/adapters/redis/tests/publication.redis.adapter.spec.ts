import { createHash } from "node:crypto";
import { UdxError } from "@udx-node/error-handling";
import { ClientClosedRedisError, ClientUnavailableRedisError, NotFoundRedisError, RedisConnector } from "@udx-node/redis-connector";
import { expect } from "chai";
import * as Sinon from "sinon";
import { TridionPublicationRedisModel } from "../../../models/adapters/redis";
import { TridionRedisModelsMockUtility } from "../../../test-utilities/mocks/tridion-redis-models.mock.utility";
import { PublicationRedisAdapter } from "../publication.redis.adapter";

describe("[Adapter] PublicationRedisAdapter", function() {
    let getStub: Sinon.SinonStub;
    let setStub: Sinon.SinonStub;

    before(function() {
        getStub = Sinon.stub(RedisConnector.prototype, "get");
        setStub = Sinon.stub(RedisConnector.prototype, "create");
    });

    after(function() {
        Sinon.restore();
    });

    describe("[Method] getPublication", function() {

        context("[Success] there is a cached publication", function() {
            let existingPublication: TridionPublicationRedisModel;
            let response: TridionPublicationRedisModel | undefined;
            let expectedKey: string;
            before(async function() {
                existingPublication = TridionRedisModelsMockUtility.tridionPublicationRedisModel();
                getStub.resolves(existingPublication);
                const hasher = createHash("sha1");
                const siteUrl = "https://example.com/uor/en/us";
                hasher.update(siteUrl);
                expectedKey = `namespace-id:1:site-url:${hasher.digest("base64")}`;
                response = await PublicationRedisAdapter.getPublication(siteUrl, 1);
            });

            after(function() {
                Sinon.reset();
            });

            it("should return the publication", function() {
                expect(existingPublication).to.exist;
                expect(response).to.deep.equal(existingPublication);
            });

            it("should use the expectedKey in the get call", function() {
                expect(getStub.firstCall.args[0]).to.equal(expectedKey);
            });
        });

        context("[Success] there is not a cached publciation", function() {
            let response: TridionPublicationRedisModel | undefined;
            let errorResponse: unknown;

            before(async function() {
                getStub.rejects(new NotFoundRedisError("n publciation found", "someUnknownKey"));

                try {
                    response = await PublicationRedisAdapter.getPublication("someSiteUrl", 1);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                Sinon.reset();
            });

            it("should return \"undefined\"", function() {
                expect(response).to.equal(undefined);
            });

            it("should not throw an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] there is a network error", function() {
            let response: TridionPublicationRedisModel | undefined;
            let errorResponse: unknown;

            before(async function() {
                getStub.rejects(new ClientUnavailableRedisError("invalidNetwork"));

                try {
                    response = await PublicationRedisAdapter.getPublication("someSiteUrl", 1);
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                Sinon.reset();
            });

            it("should not return", function() {
                expect(response).to.not.exist;
            });

            it("should throw an error", function() {
                expect(errorResponse).to.be.instanceof(UdxError);
            });
        });
    });

    describe("[Method] setPublication", function() {

        context("[Success] the publication is able to be set", function() {
            let publicationToCache: TridionPublicationRedisModel;
            let response: unknown;
            let errorResponse: unknown;

            before(async function() {
                publicationToCache = TridionRedisModelsMockUtility.tridionPublicationRedisModel();
                setStub.resolves();
                try {
                    response = await PublicationRedisAdapter.setPublication("someSiteUrl", 1, publicationToCache);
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

            it("should not throw an error", function() {
                expect(errorResponse).to.not.exist;
            });

            it("should take the publication in the second parameter", function() {
                expect(setStub.firstCall.args[1]).to.deep.equal(publicationToCache);
            });
        });

        context("[Failure] there is an error while setting the publication", function() {
            let publicationToCache: TridionPublicationRedisModel;
            let errorResponse: unknown;

            before(async function() {
                publicationToCache = TridionRedisModelsMockUtility.tridionPublicationRedisModel();
                setStub.rejects(new ClientClosedRedisError());
                try {
                    await PublicationRedisAdapter.setPublication("someSiteUrl", 1, publicationToCache);
                } catch (error) {
                    errorResponse = error;
                }
            });
            after(function() {
                Sinon.reset();
            });

            it("should throw the error from the fucntion", function() {
                expect(errorResponse).to.be.instanceof(ClientClosedRedisError);
            });
        });

    });
});
