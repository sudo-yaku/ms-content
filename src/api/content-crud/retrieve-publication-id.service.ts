import { ErrorHandlingUtility } from "@udx-node/error-handling";
import { ContentResortAreaCodeEnum } from "@udx-node/ms-content-connector";
import { TransformUtility } from "@udx-node/transform-decorators";
import { PublicationRedisAdapter } from "../../adapters/redis/publication.redis.adapter";
import { ContentTridionAdapter } from "../../adapters/tridion/content.tridion.adapter";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { PublicationNotFoundError } from "../../errors";
import { logger } from "../../logger";
import { TridionPublicationRedisModel } from "../../models/adapters/redis";

export class RetrievePublicationIdService {
    /**
     * Resolves the Tridion publicationId for the given (siteUrl, namespaceId).
     *
     * @param resortAreaCode  the resort area code
     * @param siteUrl         the normalized site URL used for the publicationMapping GraphQL query
     * @param namespaceId     the Tridion GraphQL namespace identifier
     * @param publicationType the publication type for the request
     * @returns the resolved Tridion publicationId
     */
    public static async retrievePublicationId(
        resortAreaCode: ContentResortAreaCodeEnum,
        siteUrl: string,
        namespaceId: number,
        publicationType: string
    ): Promise<number> {
        const operationId = "RetrievePublicationIdService.retrievePublicationId";
        const commonLogFields = { resortAreaCode, siteUrl, namespaceId };
        logger.info(`${operationId}: Entered`, commonLogFields, operationId);

        try {
            // 1. Cache read. The Redis adapter returns undefined on miss or error.
            const cached = await PublicationRedisAdapter.getPublication(siteUrl, namespaceId);
            if (cached?.publicationId) {
                logger.info(
                    "PublicationId served from Redis cache",
                    { ...commonLogFields, publicationId: cached.publicationId },
                    operationId
                );
                return cached.publicationId;
            }

            // 2. Cache miss. Fall back to Tridion via GraphQL.
            logger.info("PublicationId not cached; querying Tridion", commonLogFields, operationId);
            const { publicationId } = await ContentTridionAdapter.getPublication(
                resortAreaCode,
                siteUrl,
                namespaceId,
                publicationType
            );
            if (!publicationId) {
                throw ErrorHandlingUtility.logUdxError(
                    new PublicationNotFoundError(namespaceId, siteUrl),
                    "Tridion returned no publicationId for the requested siteUrl/namespaceId",
                    operationId,
                    { additionalFields: commonLogFields }
                );
            }

            // 3. Populate the cache
            const toCache = TransformUtility.createModel(
                TridionPublicationRedisModel,
                { publicationId },
                { groups: [TransformGroupEnum.FROM_TRIDION] }
            );
            await PublicationRedisAdapter.setPublication(siteUrl, namespaceId, toCache);

            logger.info(
                "PublicationId fetched from Tridion and cached",
                { ...commonLogFields, publicationId },
                operationId
            );
            return publicationId;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(
                error,
                "An error occurred while resolving the Tridion publicationId",
                operationId,
                { additionalFields: commonLogFields }
            );
        }
    }
}
