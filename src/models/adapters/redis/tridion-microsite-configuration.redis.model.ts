import { THROW_ERROR, TransformString } from "@udx-node/transform-decorators";
import { Exclude, Expose } from "class-transformer";
import { TransformGroupEnum } from "../../../enums/transform-group.enum";

@Exclude()
export class TridionMicrositeConfigurationRedisModel {
    @Expose()
    @TransformString("site", THROW_ERROR, [TransformGroupEnum.FROM_REDIS])
    @TransformString((obj: TridionMicrositeConfigurationRedisModel) => obj.site.replaceAll("/", ""), THROW_ERROR, [TransformGroupEnum.FROM_TRIDION])
    public site: string;

    @Expose()
    @TransformString("domain", THROW_ERROR, [TransformGroupEnum.FROM_REDIS])
    public domain: string;
}
