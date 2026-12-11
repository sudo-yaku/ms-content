import { ErrorHandlingUtility } from "@udx-node/error-handling";
import { NotFoundRedisError, RedisConnector } from "@udx-node/redis-connector";
import { env } from "../../env";
import { logger } from "../../logger";
import { TridionMobileCollectionConfigRedisModel } from "../../models/adapters/redis";

export class MobileCollectionConfigRedisAdapter {
    private static readonly connector = new RedisConnector({
        ...env.redis.client,
        logger,
        instanceCorrelationId: env.apiCorrelationId,
        classType: TridionMobileCollectionConfigRedisModel,
        prefix: env.redis.mobileCollectionConfigs.keyPrefix,
        defaultExpiration: env.redis.mobileCollectionConfigs.expirationMilliseconds
    });

    /**
     * Retrieve the content configs from the cache if it exists.
     *
     * @param publicationId the publication id to get the content config for
     * @returns The content configs if it exists or undefined
     */
    public static async getMobileCollectionConfigs(
        publicationId: number
    ): Promise<TridionMobileCollectionConfigRedisModel | undefined> {
        const operationId = "MobileCollectionConfigRedisAdapter.getMobileCollectionConfigs";
        const key = this.getCacheKey(publicationId);
        const commonLogFields = { publicationId, key };
        logger.info(`${operationId}: Entered`, commonLogFields, operationId);
        try {
            const redisResponse = await this.connector.get(key);
            return redisResponse;
        } catch (error) {
            if (ErrorHandlingUtility.isUdxError(error, NotFoundRedisError)) {
                return undefined;
            }
            throw ErrorHandlingUtility.logUdxError(
                error,
                "Failed to get mobile collection configs configuration for key from redis",
                operationId,
                { additionalFields: commonLogFields }
            );
        }
    }

    /**
     * Set the content configs in the cache for future use
     *
     * @param publicationId the publicationId to save the configuration for
     * @param contentConfig the configs that is to be saved in the cache
     */
    public static async setMobileCollectionConfigs(
        publicationId: number,
        contentConfig: TridionMobileCollectionConfigRedisModel
    ): Promise<void> {
        const operationId = "MobileCollectionConfigRedisAdapter.setMobileCollectionConfigs";
        const key = this.getCacheKey(publicationId);
        const commonLogFields = { publicationId, key, configuration: contentConfig };
        logger.info(`${operationId}: Entered`, commonLogFields, operationId);
        try {
            await this.connector.create(key, contentConfig);
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(error,
                "Failed to set mobile collection configurations for key",
                operationId,
                { additionalFields: commonLogFields }
            );
        }
    }

    /**
     * A simple method to obtain the cache key for the content configurations
     *
     * @param publicationId the publication id to use for the key
     * @returns the cache key for the content config
     */
    private static getCacheKey(publicationId: number): string {
        const operationId = "MobileCollectionConfigRedisAdapter.getCacheKey";
        logger.info(`${operationId}: Entered`, { publicationId }, operationId);
        return `publication-id:${publicationId}`;
    }
}
