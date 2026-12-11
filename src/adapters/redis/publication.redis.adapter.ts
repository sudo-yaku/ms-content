import { createHash } from "node:crypto";
import { ErrorHandlingUtility } from "@udx-node/error-handling";
import { NotFoundRedisError, RedisConnector, RedisDataTypeEnum } from "@udx-node/redis-connector";
import { env } from "../../env";
import { logger } from "../../logger";
import { TridionPublicationRedisModel } from "../../models/adapters/redis";

export class PublicationRedisAdapter {

    private static readonly connector =
        new RedisConnector({
            ...env.redis.client,
            logger,
            prefix: env.redis.publication.prefix,
            instanceCorrelationId: env.apiCorrelationId,
            classType: TridionPublicationRedisModel
        });

    /**
     * A method to retrieve the publication from the Redis cache instead of
     * having to call to Tridion.
     *
     * @param siteUrl the siteUrl to retrieve the publciationId of
     * @param namespaceId the namespaceId
     *
     * @returns The cached publicaiton response from Tridion or undefined
     */
    public static async getPublication(
        siteUrl: string,
        namespaceId: number
    ): Promise<TridionPublicationRedisModel | undefined> {
        const operationId = "PublicationRedisAdapter.getPublication";
        const cacheKey = this.getCacheKey(siteUrl, namespaceId);
        const commonLogFields = { siteUrl, namespaceId, cacheKey };
        logger.info(`${operationId}: Entered`, commonLogFields, operationId);
        try {
            const publication = await this.connector.get(cacheKey, RedisDataTypeEnum.JSON);
            logger.info("Publication found in cache", { ...commonLogFields, publication }, operationId);
            return publication;
        } catch (error) {
            const udxError = ErrorHandlingUtility.toUdxError(error);
            if (ErrorHandlingUtility.isUdxError(udxError, NotFoundRedisError)) {
                logger.warn("No cached publication found", commonLogFields, operationId);
                return undefined;
            }
            throw ErrorHandlingUtility.logUdxError(
                error,
                "Failed to get publication from Redis",
                operationId,
                { additionalFields: commonLogFields }
            );

        }
    }

    /**
     * A method to set the publication into the Redis cache.
     * Used after retrieving the publication from Tridion.
     *
     * @param siteUrl the siteUrl to retrieve the publciationId of
     * @param namespaceId the namespaceId
     * @param publication the publication that is to be cached from Tridion
     *
     * @returns no return
     */
    public static async setPublication(
        siteUrl: string,
        namespaceId: number,
        publication: TridionPublicationRedisModel
    ): Promise<void> {
        const operationId = "PublicationRedisAdapter.setPublication";
        const cacheKey = this.getCacheKey(siteUrl, namespaceId);
        const commonLogFields = {
            siteUrl,
            namespaceId,
            cacheKey,
            publicationId: publication.publicationId
        };
        logger.info(`${operationId}: Entered`, commonLogFields, operationId);
        await this.connector.create(
            cacheKey,
            publication,
            RedisDataTypeEnum.JSON,
            env.redis.publication.expirationMilliseconds
        );
    }

    /**
     * A helper method to create the cache key in a consistent manner.
     * The key is made up of the namespaceId and the siteUrl, with the
     * siteUrl being hashed through a SHA-1 hasher and encoded to base64
     * for compatibility.
     *
     * @param siteUrl the siteUrl to create the key for
     * @param namespaceId the namespaceId to set the key for
     *
     * @returns the redis key for he given namepsace and siteUrl
     */
    private static getCacheKey(
        siteUrl: string,
        namespaceId: number
    ): string {
        const operationId = "PublicationRedisAdapter.getCacheKey";
        const hasher = createHash("sha1");
        hasher.update(siteUrl);
        const hashedSite = hasher.digest("base64");
        const commonLogFields = { siteUrl, namespaceId, hashedSite };
        logger.info(`${operationId}: Entered`, commonLogFields, operationId);
        return `namespace-id:${namespaceId}:site-url:${hashedSite}`;
    }
}
