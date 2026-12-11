import { THROW_ERROR, TransformNumber, TransformString } from "@udx-node/transform-decorators";
import { Exclude, Expose } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { TcmIdUtility } from "../../utilities/tcm-id.utility";

interface DynamicPresentationSource {
    component?: { id?: string };
    componentTemplate?: { id?: string };
}

/**
 * A dynamic component presentation on the pageinfo resources page that must be fetched separately.
 */
@Exclude()
export class PageInfoDynamicPresentationLogicModel {
    /**
     * The full component tcm id, used to key the fetched content back to its page position.
     */
    @Expose()
    @TransformString("component.id", THROW_ERROR, [TransformGroupEnum.FROM_TRIDION])
    public componentTcmId: string;

    @Expose()
    @TransformNumber(
        (presentation: DynamicPresentationSource) => TcmIdUtility.parseItemId(presentation.component?.id),
        THROW_ERROR,
        [TransformGroupEnum.FROM_TRIDION]
    )
    public componentId: number;

    @Expose()
    @TransformNumber(
        (presentation: DynamicPresentationSource) => TcmIdUtility.parseItemId(presentation.componentTemplate?.id),
        THROW_ERROR,
        [TransformGroupEnum.FROM_TRIDION]
    )
    public templateId: number;
}
