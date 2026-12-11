import { THROW_ERROR, TransformObjectArray, TransformString } from "@udx-node/transform-decorators";
import { Exclude, Expose, Type } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { KeywordsByCategoryKeyLogicModel } from "./keywords-by-category-key.logic.model";

@Exclude()
export class KeywordLogicModel {
    @Expose()
    @TransformString("id", THROW_ERROR, [TransformGroupEnum.FROM_LOGIC])
    public id: string;

    @Expose()
    @Type(() => KeywordsByCategoryKeyLogicModel)
    @TransformObjectArray(
        "data",
        () => KeywordsByCategoryKeyLogicModel,
        THROW_ERROR,
        [TransformGroupEnum.FROM_TRIDION]
    )
    public data: KeywordsByCategoryKeyLogicModel[];

    @Expose()
    @TransformString("schema", THROW_ERROR, [TransformGroupEnum.FROM_LOGIC])
    public schema: string;

    @Expose()
    @TransformString("language", THROW_ERROR, [TransformGroupEnum.FROM_LOGIC])
    public language: string;
}
