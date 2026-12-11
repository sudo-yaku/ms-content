import { TridionComponentPresentationsMockUtility } from "@udx-node/tridion-connector";
import { expect } from "chai";
import { TridionPublishDateUtility } from "../tridion-publish-date.utility";

describe("[Utility] TridionPublishDateUtility", function() {
    describe("[Method] parseTimestamp", function() {
        context("[Success] Valid Publish Date", function() {
            let response: number | undefined;
            before(function() {
                response = TridionPublishDateUtility.parseTimestamp(
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
                        node: { component: { lastPublishDate: "2024-01-01T00:00:00.701-04:00" } }
                    })
                );
            });

            it("should have returned the epoch milliseconds", function() {
                expect(response).to.equal(Date.parse("2024-01-01T00:00:00.701-04:00"));
            });
        });

        context("[Failure] Invalid Publish Date", function() {
            let response: number | undefined;
            before(function() {
                response = TridionPublishDateUtility.parseTimestamp(
                    TridionComponentPresentationsMockUtility.tridionComponentPresentationEdgeResponseModel({
                        node: { component: { lastPublishDate: "not-a-date" } }
                    })
                );
            });

            it("should have returned undefined", function() {
                expect(response).to.not.exist;
            });
        });
    });
});
