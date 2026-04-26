import {
  List, Datagrid, TextField, NumberField,
  Edit, SimpleForm, TextInput,
  Create, EditButton, DeleteButton,
} from 'react-admin';

export const GenreList = () => (
  <List sort={{ field: 'name', order: 'ASC' }}>
    <Datagrid rowClick="edit">
      <TextField source="id" />
      <TextField source="name" />
      <NumberField source="movie_count" label="Movies" />
      <NumberField source="series_count" label="Series" />
      <EditButton />
      <DeleteButton />
    </Datagrid>
  </List>
);

export const GenreEdit = () => (
  <Edit>
    <SimpleForm>
      <TextInput source="name" fullWidth required />
    </SimpleForm>
  </Edit>
);

export const GenreCreate = () => (
  <Create>
    <SimpleForm>
      <TextInput source="name" fullWidth required />
    </SimpleForm>
  </Create>
);
