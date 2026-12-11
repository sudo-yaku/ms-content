import { TransformObjectArray, TransformStringArray } from "@udx-node/transform-decorators";
import { Exclude, Expose, Type } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { TridionEmbeddedResourceLogicModel } from "./tridion-embedded-resource.logic.model";
import { TridionLinkedComponentValueLogicModel } from "./tridion-linked-component-value.logic.model";

/**
 * The subset of a published Tridion field the pageinfo transforms depend on.
 */
@Exclude()
export class TridionFieldLogicModel {
    @Expose()
    @TransformStringArray("Values", [], [TransformGroupEnum.FROM_TRIDION])
    public values: string[];

    @Expose()
    @TransformObjectArray(
        "EmbeddedValues",
        () => TridionEmbeddedResourceLogicModel,
        [],
        [TransformGroupEnum.FROM_TRIDION]
    )
    @Type(() => TridionEmbeddedResourceLogicModel)
    public embeddedValues: TridionEmbeddedResourceLogicModel[];

    @Expose()
    @TransformObjectArray(
        "LinkedComponentValues",
        () => TridionLinkedComponentValueLogicModel,
        [],
        [TransformGroupEnum.FROM_TRIDION]
    )
    @Type(() => TridionLinkedComponentValueLogicModel)
    public linkedComponentValues: TridionLinkedComponentValueLogicModel[];
}
