import { ErrorHandlingUtility } from "@udx-node/error-handling";
import { NotFoundRedisError, RedisConnector } from "@udx-node/redis-connector";
import { env } from "../../env";
import { logger } from "../../logger";
import { TridionMicrositeConfigurationWrapperRedisModel } from "../../models/adapters/redis/tridion-microsite-configuration-wrapper.redis.model";
import { TridionMicrositeConfigurationRedisModel } from "../../models/adapters/redis/tridion-microsite-configuration.redis.model";

export class MicrositeConfiguratorRedisAdapter {
    private static readonly connector = new RedisConnector({
        ...env.redis.client,
        logger,
        instanceCorrelationId: env.apiCorrelationId,
        classType: TridionMicrositeConfigurationWrapperRedisModel,
        prefix: env.redis.micrositeConfigurator.prefix,
        defaultExpiration: env.redis.micrositeConfigurator.expirationMilliseconds
    });

    /**
     * Retrieve the microsite configuration from the cache if it exists.
     *
     * @param publicationId the publication id to get the microsite config for
     * @returns The microsite configuration if it exists or undefined
     */
    public static async getMicrositeConfiguration(
        publicationId: number
    ): Promise<TridionMicrositeConfigurationRedisModel[] | undefined> {
        const operationId = "MicrositeConfiguratorRedisAdapter.getMicrositeConfiguration";
        const key = this.getCacheKey(publicationId);
        const commonLogFields = { publicationId, key };
        logger.info(`${operationId}: Entered`, commonLogFields, operationId);
        try {
            const redisResponse = await this.connector.get(key);
            return redisResponse.data;
        } catch (error) {
            if (ErrorHandlingUtility.isUdxError(error, NotFoundRedisError)) {
                return undefined;
            }
            throw ErrorHandlingUtility.logUdxError(
                error,
                "Failed to get microsite configuration for key from redis",
                operationId,
                { additionalFields: commonLogFields }
            );
        }
    }

    /**
     * Set the microsites configuration in the cache for future use
     *
     * @param publicationId the publicationId to save the configuration for
     * @param configuration the configuration that is to be saved in the cache
     */
    public static async setMicrositeConfiguration(
        publicationId: number,
        configuration: TridionMicrositeConfigurationRedisModel[]
    ): Promise<void> {
        const operationId = "MicrositeConfiguratorRedisAdaptor.setMicrositeConfiguration";
        const key = this.getCacheKey(publicationId);
        const commonLogFields = { publicationId, key, configuration };
        logger.info(`${operationId}: Entered`, commonLogFields, operationId);
        try {
            await this.connector.create(key, { data: configuration });
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(error,
                "Failed to set microsite configuration for key",
                operationId,
                { additionalFields: commonLogFields }
            );
        }
    }

    /**
     * A simple method to obtain the cache key for the microsite configuration
     *
     * @param publicationId the publication id to use for the key
     * @returns the cache key for the microsite configuration
     */
    private static getCacheKey(publicationId: number): string {
        const operationId = "MicrositeConfiguratorRedisAdapter.getCacheKey";
        logger.info(`${operationId}: Entered`, { publicationId }, operationId);
        return `publication-id:${publicationId}`;
    }
}
