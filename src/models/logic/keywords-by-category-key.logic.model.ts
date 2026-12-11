import { THROW_ERROR, TransformString } from "@udx-node/transform-decorators";
import { Exclude, Expose } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";

@Exclude()
export class KeywordsByCategoryKeyLogicModel {
    @Expose()
    @TransformString("node.title", THROW_ERROR, [TransformGroupEnum.FROM_TRIDION])
    public Title: string;

    @Expose()
    @TransformString("node.key", THROW_ERROR, [TransformGroupEnum.FROM_TRIDION])
    public Key: string;

    @Expose()
    @TransformString("node.description", THROW_ERROR, [TransformGroupEnum.FROM_TRIDION])
    public Description: string;
}
