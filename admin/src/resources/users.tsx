import {
  List, Datagrid, TextField, BooleanField, DateField,
  Edit, SimpleForm, TextInput, BooleanInput, SelectInput,
  EditButton, FilterButton, TopToolbar, ExportButton,
} from 'react-admin';

const TIER_CHOICES = [
  { id: 'free', name: 'Free' },
  { id: 'basic', name: 'Basic' },
  { id: 'standard', name: 'Standard' },
  { id: 'premium', name: 'Premium' },
];

const ListActions = () => (
  <TopToolbar>
    <FilterButton />
    <ExportButton />
  </TopToolbar>
);

const userFilters = [
  <TextInput key="email" source="email" label="Search email" alwaysOn />,
  <SelectInput key="tier" source="subscription_tier" choices={TIER_CHOICES} />,
  <BooleanInput key="active" source="is_active" label="Active" />,
];

export const UserList = () => (
  <List filters={userFilters} actions={<ListActions />} sort={{ field: 'created_at', order: 'DESC' }}>
    <Datagrid rowClick="edit">
      <TextField source="email" />
      <TextField source="display_name" label="Name" />
      <TextField source="subscription_tier" label="Tier" />
      <BooleanField source="is_active" label="Active" />
      <BooleanField source="is_admin" label="Admin" />
      <BooleanField source="email_verified" label="Verified" />
      <DateField source="created_at" label="Joined" showTime={false} />
      <EditButton />
    </Datagrid>
  </List>
);

export const UserEdit = () => (
  <Edit>
    <SimpleForm>
      <TextInput source="email" disabled fullWidth />
      <TextInput source="display_name" label="Display Name" fullWidth />
      <SelectInput source="subscription_tier" label="Subscription Tier" choices={TIER_CHOICES} />
      <BooleanInput source="is_active" label="Active" />
      <BooleanInput source="is_admin" label="Admin Access" />
    </SimpleForm>
  </Edit>
);
