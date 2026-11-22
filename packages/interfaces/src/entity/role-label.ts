import * as _ from 'lodash-es';
import {type DslPvc, type EntityLabelData, type InterfaceEntityType, NDM_INTERFACE_TYPE} from '../entity-model.types';
import type {InterfaceEntity} from './interface.entity';

const getBaseLabelData = (entity: InterfaceEntity): EntityLabelData => ({
  label: entity.description.readConfig() || entity.name,
});

export const getIpvcRoleLabelData = (
  entity: InterfaceEntity,
  roleOwner: InterfaceEntityType | null,
): EntityLabelData => {
  const labelData = roleOwner ? roleOwner.getLabelData() : getBaseLabelData(entity);
  const vlanList = entity.type === NDM_INTERFACE_TYPE.Vlan ? [String(entity.getIndex())] : [];
  const pvcList: DslPvc[] = [];

  if (entity.type === NDM_INTERFACE_TYPE.Pvc) {
    pvcList.push({
      vpi: _.get(entity.dto, 'show.vpi', ''),
      vci: _.get(entity.dto, 'show.vci', ''),
      encapsulation: _.get(entity.dto, 'show.encapsulation', ''),
    });
  }

  labelData.suffixData = {
    vlanList,
    pvcList,
    role: entity.roles.getRoles()[0],
  };

  return labelData;
};

export const getIpoeRoleLabelData = (entity: InterfaceEntity): EntityLabelData => {
  const roleOwner = entity.roles.getRoleOwner();

  if (!roleOwner) {
    return getBaseLabelData(entity);
  }

  const ipoeOwner = roleOwner.roles.hasRoleOwner() ? roleOwner.roles.getRoleOwner() : roleOwner;

  if (!ipoeOwner) {
    return getBaseLabelData(entity);
  }

  const isAdditionalVlan = ipoeOwner.name !== roleOwner.name;
  const labelData = ipoeOwner.getLabelData();

  labelData.suffixData = {
    vlanList: [String(_.get(entity.dto, 'show.index', ''))],
    isAdditionalVlan,
    role: entity.roles.getRoles()[0],
  };

  return labelData;
};
