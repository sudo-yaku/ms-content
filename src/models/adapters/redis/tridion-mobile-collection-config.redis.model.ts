import { THROW_ERROR, TransformNumber } from "@udx-node/transform-decorators";
import { Exclude, Expose } from "class-transformer";
import { TransformGroupEnum } from "../../../enums/transform-group.enum";

@Exclude()
export class TridionMobileCollectionConfigRedisModel {
    @Expose()
    @TransformNumber("mobileChildComponentTemplateId", THROW_ERROR, [TransformGroupEnum.FROM_TRIDION, TransformGroupEnum.FROM_REDIS])
    public mobileChildComponentTemplateId: number;

    @Expose()
    @TransformNumber("mobileCollectionTemplateId", THROW_ERROR, [TransformGroupEnum.FROM_TRIDION, TransformGroupEnum.FROM_REDIS])
    public mobileCollectionTemplateId: number;

    @Expose()
    @TransformNumber("mobileAllSetAndLayoutCollectionsTemplateId", THROW_ERROR, [TransformGroupEnum.FROM_TRIDION, TransformGroupEnum.FROM_REDIS])
    public mobileAllSetAndLayoutCollectionsTemplateId: number;
}
