import {
  List, Datagrid, TextField, NumberField, BooleanField, DateField,
  Edit, SimpleForm, TextInput, NumberInput, BooleanInput, SelectInput, SelectArrayInput,
  Create, EditButton, DeleteButton, FilterButton, TopToolbar,
  CreateButton, ExportButton, useGetList, FunctionField,
} from 'react-admin';

const useGenreChoices = () => {
  const { data } = useGetList('genres', { pagination: { page: 1, perPage: 100 }, sort: { field: 'name', order: 'ASC' } });
  return (data || []).map((g: any) => ({ id: g.id, name: g.name }));
};

const STATUS_CHOICES = [
  { id: 'ongoing', name: 'Ongoing' },
  { id: 'completed', name: 'Completed' },
  { id: 'cancelled', name: 'Cancelled' },
  { id: 'upcoming', name: 'Upcoming' },
];

const ListActions = () => (
  <TopToolbar>
    <FilterButton />
    <CreateButton />
    <ExportButton />
  </TopToolbar>
);

const seriesFilters = [
  <TextInput key="title" source="title" label="Search title" alwaysOn />,
  <SelectInput key="status" source="status" choices={STATUS_CHOICES} />,
  <BooleanInput key="published" source="is_published" label="Published" />,
];

export const SeriesList = () => (
  <List filters={seriesFilters} actions={<ListActions />} sort={{ field: 'created_at', order: 'DESC' }}>
    <Datagrid rowClick="edit">
      <TextField source="title" />
      <NumberField source="release_year" label="Year" />
      <NumberField source="rating" options={{ maximumFractionDigits: 1 }} />
      <TextField source="status" />
      <BooleanField source="is_published" label="Published" />
      <FunctionField label="Genres" render={(record: any) => {
        const genres = record?.genres;
        if (!genres || !Array.isArray(genres)) return '–';
        return genres.map((g: any) => g.name).join(', ');
      }} />
      <DateField source="created_at" label="Created" showTime={false} />
      <EditButton />
      <DeleteButton />
    </Datagrid>
  </List>
);

const SeriesForm = () => {
  const genreChoices = useGenreChoices();
  return (
    <SimpleForm>
      <TextInput source="title" fullWidth required />
      <TextInput source="description" multiline rows={4} fullWidth />
      <NumberInput source="release_year" label="Release Year" />
      <NumberInput source="rating" min={0} max={10} step={0.1} />
      <TextInput source="poster_url" label="Poster URL" fullWidth />
      <SelectInput source="status" choices={STATUS_CHOICES} />
      <SelectArrayInput source="genre_ids" label="Genres" choices={genreChoices} />
      <BooleanInput source="is_published" label="Published" />
    </SimpleForm>
  );
};

export const SeriesEdit = () => (
  <Edit>
    <SeriesForm />
  </Edit>
);

export const SeriesCreate = () => (
  <Create>
    <SeriesForm />
  </Create>
);
