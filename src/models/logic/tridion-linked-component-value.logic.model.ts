import { TransformString } from "@udx-node/transform-decorators";
import { Exclude, Expose } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";

@Exclude()
export class TridionLinkedComponentValueLogicModel {
    @Expose()
    @TransformString("Id", undefined, [TransformGroupEnum.FROM_TRIDION])
    public id?: string;
}
