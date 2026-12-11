import { THROW_ERROR, TransformObjectArray } from "@udx-node/transform-decorators";
import { Exclude, Expose, Type } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { TridionComponentPresentationLogicModel } from "./tridion-component-presentation.logic.model";

/**
 * The subset of a published Tridion page the pageinfo transforms depend on.
 */
@Exclude()
export class TridionPageLogicModel {
    @Expose()
    @TransformObjectArray(
        "ComponentPresentations",
        () => TridionComponentPresentationLogicModel,
        THROW_ERROR,
        [TransformGroupEnum.FROM_TRIDION]
    )
    @Type(() => TridionComponentPresentationLogicModel)
    public componentPresentations: TridionComponentPresentationLogicModel[];
}
