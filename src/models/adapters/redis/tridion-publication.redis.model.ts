import { THROW_ERROR, TransformNumber } from "@udx-node/transform-decorators";
import { Exclude, Expose } from "class-transformer";
import { TransformGroupEnum } from "../../../enums/transform-group.enum";

@Exclude()
export class TridionPublicationRedisModel {

    /**
     * Identifies the publication ID of the item.
     */
    @Expose()
    @TransformNumber("publicationId", THROW_ERROR, [TransformGroupEnum.FROM_REDIS])
    public publicationId: number;
}
