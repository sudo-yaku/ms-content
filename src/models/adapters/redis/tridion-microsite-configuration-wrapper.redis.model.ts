import { Exclude, Expose, Type } from "class-transformer";
import { TridionMicrositeConfigurationRedisModel } from "./tridion-microsite-configuration.redis.model";

@Exclude()
export class TridionMicrositeConfigurationWrapperRedisModel {
    @Expose()
    @Type(() => TridionMicrositeConfigurationRedisModel)
    public data: TridionMicrositeConfigurationRedisModel[];
}
